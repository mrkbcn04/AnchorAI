import { useClerk, useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DeviceInfo from "react-native-device-info";
import DeletionScheduledModal from "./DeletionScheduledModal";
import IncorrectPasswordModal from "./IncorrectPasswordModal";

import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const TEXT_PRIMARY = "#1F2937";
const TEXT_SECONDARY = "#6B7280";
const BORDER_COLOR = "#E5E7EB";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

interface DeleteAccountConfirmationProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const DeleteAccountConfirmation: React.FC<DeleteAccountConfirmationProps> = ({
  visible,
  onClose,
  onConfirm,
}) => {
  // ✅ FIX: Grab toggleDarkMode to revert to Light Mode on logout
  const { isDarkMode, toggleDarkMode } = useTheme();

  const { user } = useUser();
  const { signOut } = useClerk();

  const [password, setPassword] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [hasAgreed, setHasAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [accountEmail, setAccountEmail] = useState<string>("");

  const [showScheduledModal, setShowScheduledModal] = useState(false);
  const [showIncorrectPasswordModal, setShowIncorrectPasswordModal] =
    useState(false);
  const [deletionDateStr, setDeletionDateStr] = useState("");

  const isGoogleAuth =
    user?.externalAccounts?.some((acc) => acc.provider === "google") ?? false;

  useEffect(() => {
    if (!visible) return;
    const loadEmail = async () => {
      const clerkEmail = user?.primaryEmailAddress?.emailAddress;
      const storedEmail = await AsyncStorage.getItem("userEmail");
      setAccountEmail(clerkEmail || storedEmail || "");
    };
    loadEmail();
  }, [visible, user]);

  useEffect(() => {
    if (!visible) {
      setPassword("");
      setConfirmEmail("");
      setHasAgreed(false);
      setShowPassword(false);
      setIsDeleting(false);
    }
  }, [visible]);

  const emailMatches =
    accountEmail.length > 0 &&
    confirmEmail.trim().toLowerCase() === accountEmail.toLowerCase();

  const isFormValid =
    hasAgreed && emailMatches && (isGoogleAuth || password.trim().length > 0);

  const emailFieldDirty = confirmEmail.trim().length > 0;
  const showEmailError = emailFieldDirty && !emailMatches;
  const showEmailSuccess = emailFieldDirty && emailMatches;

  const getDeviceInfo = () => {
    const os = Platform.OS === "ios" ? "iOS" : "Android";
    const model = DeviceInfo.getModel();
    return `${os} ${model}`;
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return "Location Permission Denied";
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const place = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      if (place && place.length > 0) {
        return [place[0].city, place[0].region, place[0].country]
          .filter(Boolean)
          .join(", ");
      }
      return "Unknown Coordinates";
    } catch (error) {
      return "Location Unavailable";
    }
  };

  const handleDeleteConfirm = async () => {
    if (!isFormValid) return;

    setIsDeleting(true);

    try {
      const accountId = (await AsyncStorage.getItem("accountId")) || undefined;

      if (!accountId) {
        setIsDeleting(false);
        Alert.alert(
          "Error",
          "Could not retrieve your account ID. Please sign out, sign back in, and try again.",
        );
        return;
      }

      const locationStr = await getCurrentLocation();

      const payload: Record<string, any> = {
        accountId,
        email: accountEmail,
        deviceModel: getDeviceInfo(),
        location: locationStr,
      };

      if (!isGoogleAuth) {
        payload.password = password;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(`${API_URL}/api/delete-account`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const contentType = response.headers.get("content-type");
      const isJson = contentType?.includes("application/json");
      const data = isJson
        ? await response.json()
        : { message: await response.text() };

      if (!response.ok) {
        const isHtmlErrorPage =
          !isJson &&
          typeof data.message === "string" &&
          /<\/?[a-z][\s\S]*>/i.test(data.message);

        if (
          response.status === 401 ||
          data.message?.toLowerCase?.().includes("password") ||
          data.message?.toLowerCase?.().includes("incorrect")
        ) {
          setShowIncorrectPasswordModal(true);
        } else {
          Alert.alert(
            "Error",
            isHtmlErrorPage
              ? "The account deletion service is temporarily unavailable. Please try again later."
              : data.message || "Failed to request account deletion.",
          );
        }
        setIsDeleting(false);
        return;
      }

      const fallbackDate = new Date();
      fallbackDate.setDate(fallbackDate.getDate() + 3);
      setDeletionDateStr(
        fallbackDate.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
      );

      // ✅ FIX: Removed onConfirm() from here! This stops profile.tsx from closing the modal prematurely.
      setShowScheduledModal(true);
      setIsDeleting(false);
    } catch (error: any) {
      setIsDeleting(false);
      if (error.name === "AbortError") {
        Alert.alert(
          "Request Timed Out",
          "The server took too long to respond. Please check your connection and try again.",
        );
      } else {
        Alert.alert(
          "Network Error",
          "Please check your internet connection and try again.",
        );
      }
    }
  };

  const handleFinishProcess = async () => {
    setShowScheduledModal(false);

    // 1️⃣ Send API request to wipe the Expo Push Token
    try {
      const pushToken = await AsyncStorage.getItem("expoPushToken");
      if (pushToken && accountEmail) {
        await fetch(`${API_URL}/api/accounts/push-token`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            email: accountEmail,
            expoPushToken: pushToken,
          }),
        });
      }
    } catch (e) {
      console.warn("Failed to clear push token", e);
    }

    // 2️⃣ Wipe all local app storage completely
    await AsyncStorage.clear();

    // 3️⃣ Revert theme back to light mode
    if (isDarkMode && toggleDarkMode) {
      toggleDarkMode();
    }

    // 4️⃣ Safely Sign out of Clerk Session
    if (user) {
      try {
        await signOut();
      } catch (_) {}
    }

    // 5️⃣ Close modal states & redirect to login
    onConfirm();
    onClose();
    router.replace("/login");
  };

  if (!visible && !showScheduledModal && !showIncorrectPasswordModal)
    return null;

  return (
    <>
      <Modal
        animationType="fade"
        transparent={true}
        visible={visible}
        onRequestClose={onClose}
        statusBarTranslucent={true}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <View
            style={[styles.modalContent, isDarkMode && darkStyles.modalContent]}
          >
            <ScrollView
              contentContainerStyle={styles.scrollContainer}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
            >
              <View style={styles.innerContent}>
                <View
                  style={[
                    styles.iconContainer,
                    isDarkMode && darkStyles.iconContainer,
                  ]}
                >
                  <Ionicons name="warning" size={32} color="#EF4444" />
                </View>

                <Text
                  style={[
                    styles.modalTitle,
                    isDarkMode && darkStyles.textPrimary,
                  ]}
                >
                  Deactivate Account
                </Text>

                <View
                  style={[
                    styles.warningBox,
                    isDarkMode && darkStyles.warningBox,
                  ]}
                >
                  <Text
                    style={[
                      styles.warningText,
                      isDarkMode && darkStyles.warningText,
                    ]}
                  >
                    Your account will be scheduled for deactivation for 3 days.
                    During this time, you can cancel the request by logging in
                    with your account. After the 3-day period, the deactivation
                    process will be irreversible and all your information will
                    be archived.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.checkboxContainer}
                  onPress={() => setHasAgreed(!hasAgreed)}
                  disabled={isDeleting}
                >
                  <View
                    style={[
                      styles.checkbox,
                      isDarkMode && darkStyles.checkboxBorder,
                      hasAgreed && styles.checkboxChecked,
                    ]}
                  >
                    {hasAgreed && (
                      <Ionicons name="checkmark" size={16} color="white" />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.checkboxLabel,
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                  >
                    I understand and agree to the conditions and warning.
                  </Text>
                </TouchableOpacity>

                <View style={styles.inputContainer}>
                  <Text
                    style={[
                      styles.inputLabel,
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    Enter your email to confirm:
                  </Text>
                  <View
                    style={[
                      styles.textInputWrapper,
                      isDarkMode && darkStyles.inputBg,
                      showEmailError &&
                        (isDarkMode
                          ? darkStyles.inputBorderError
                          : styles.inputBorderError),
                      showEmailSuccess &&
                        (isDarkMode
                          ? darkStyles.inputBorderSuccess
                          : styles.inputBorderSuccess),
                    ]}
                  >
                    <TextInput
                      style={[
                        styles.textInput,
                        isDarkMode && darkStyles.textPrimary,
                      ]}
                      placeholder="youremail@example.com"
                      placeholderTextColor={isDarkMode ? "#64748B" : "#9CA3AF"}
                      value={confirmEmail}
                      onChangeText={setConfirmEmail}
                      editable={!isDeleting}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      autoCorrect={false}
                    />
                    {showEmailSuccess && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color="#22C55E"
                        style={styles.inputIcon}
                      />
                    )}
                    {showEmailError && (
                      <Ionicons
                        name="close-circle"
                        size={20}
                        color="#EF4444"
                        style={styles.inputIcon}
                      />
                    )}
                  </View>
                  {showEmailError && (
                    <Text style={styles.fieldErrorText}>
                      Email does not match your account email.
                    </Text>
                  )}
                </View>

                {!isGoogleAuth && (
                  <View style={styles.inputContainer}>
                    <Text
                      style={[
                        styles.inputLabel,
                        isDarkMode && darkStyles.textSecondary,
                      ]}
                    >
                      Enter your password to confirm:
                    </Text>
                    <View
                      style={[
                        styles.passwordInputWrapper,
                        isDarkMode && darkStyles.inputBg,
                      ]}
                    >
                      <TextInput
                        style={[
                          styles.passwordInput,
                          isDarkMode && darkStyles.textPrimary,
                        ]}
                        secureTextEntry={!showPassword}
                        placeholder="Password"
                        placeholderTextColor={
                          isDarkMode ? "#64748B" : "#9CA3AF"
                        }
                        value={password}
                        onChangeText={setPassword}
                        editable={!isDeleting}
                      />
                      <TouchableOpacity
                        style={styles.eyeIcon}
                        onPress={() => setShowPassword(!showPassword)}
                        disabled={isDeleting}
                      >
                        <Ionicons
                          name={showPassword ? "eye-off" : "eye"}
                          size={20}
                          color={isDarkMode ? "#64748B" : TEXT_SECONDARY}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                <View style={styles.deleteModalButtons}>
                  <TouchableOpacity
                    style={[
                      styles.deleteCancelButton,
                      isDarkMode && darkStyles.cancelButton,
                    ]}
                    onPress={onClose}
                    disabled={isDeleting}
                  >
                    <Text
                      style={[
                        styles.deleteCancelButtonText,
                        isDarkMode && darkStyles.textSecondary,
                      ]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.deleteConfirmButton,
                      (!isFormValid || isDeleting) &&
                        styles.deleteConfirmButtonDisabled,
                    ]}
                    onPress={handleDeleteConfirm}
                    disabled={!isFormValid || isDeleting}
                  >
                    {isDeleting ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <Text style={styles.deleteConfirmButtonText}>
                        Confirm
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ✅ Handled independently now via handleFinishProcess */}
      <DeletionScheduledModal
        visible={showScheduledModal}
        onClose={handleFinishProcess}
        deletionDate={deletionDateStr}
      />

      <IncorrectPasswordModal
        visible={showIncorrectPasswordModal}
        onClose={() => setShowIncorrectPasswordModal(false)}
      />
    </>
  );
};

export default DeleteAccountConfirmation;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 24,
    width: "100%",
    maxWidth: 380,
    maxHeight: "90%",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    overflow: "hidden",
  },
  scrollContainer: {
    flexGrow: 1,
  },
  innerContent: {
    alignItems: "center",
    padding: 24,
    width: "100%",
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: TEXT_PRIMARY,
    marginBottom: 16,
    textAlign: "center",
  },
  warningBox: {
    backgroundColor: "#FEF2F2",
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#EF4444",
    marginBottom: 20,
    width: "100%",
  },
  warningText: {
    fontSize: 14,
    color: "#991B1B",
    lineHeight: 20,
  },
  inputContainer: {
    width: "100%",
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    marginBottom: 8,
    marginLeft: 4,
    alignSelf: "flex-start",
  },
  textInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 12,
  },
  textInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: TEXT_PRIMARY,
  },
  inputBorderError: {
    borderColor: "#EF4444",
    backgroundColor: "#FFF5F5",
  },
  inputBorderSuccess: {
    borderColor: "#22C55E",
    backgroundColor: "#F0FDF4",
  },
  inputIcon: {
    marginLeft: 8,
  },
  fieldErrorText: {
    fontSize: 12,
    color: "#EF4444",
    marginTop: 5,
    marginLeft: 4,
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
    paddingRight: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: TEXT_SECONDARY,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  checkboxChecked: {
    backgroundColor: "#EF4444",
    borderColor: "#EF4444",
  },
  checkboxLabel: {
    fontSize: 13,
    color: TEXT_PRIMARY,
    flexShrink: 1,
    lineHeight: 20,
  },
  passwordInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
  },
  passwordInput: {
    flex: 1,
    padding: 12,
    fontSize: 15,
    color: TEXT_PRIMARY,
  },
  eyeIcon: {
    padding: 12,
  },
  deleteModalButtons: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    marginTop: 8,
  },
  deleteCancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteConfirmButton: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteConfirmButtonDisabled: {
    opacity: 0.45,
  },
  deleteCancelButtonText: {
    color: "#4B5563",
    fontSize: 16,
    fontWeight: "600",
  },
  deleteConfirmButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

const darkStyles = StyleSheet.create({
  modalContent: { backgroundColor: "#1E293B" },
  iconContainer: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  warningBox: { backgroundColor: "#3B1219" },
  warningText: { color: "#FCA5A5" },
  inputBg: { backgroundColor: "#0F172A", borderColor: "#334155" },
  inputBorderError: { borderColor: "#EF4444", backgroundColor: "#450A0A" },
  inputBorderSuccess: { borderColor: "#22C55E", backgroundColor: "#052E16" },
  cancelButton: { backgroundColor: "#334155" },
  checkboxBorder: { borderColor: "#64748B" },
});
