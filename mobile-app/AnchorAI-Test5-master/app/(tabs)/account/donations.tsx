import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  Dimensions,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  AppState,
} from "react-native";
import * as WebBrowser from "expo-web-browser";

import LoadingDots from "../../components/LoadingDots";
import CustomAlertModal from "../../components/CustomAlertModal";
import PaymentStatusModal from "../../components/PaymentStatusModal";
import { useTheme } from "../../../context/ThemeContext";

let isNavigating = false;
const withPreventDoubleTap = (func: any) => {
  return (...args: any[]) => {
    if (isNavigating) return;
    isNavigating = true;
    setTimeout(() => {
      isNavigating = false;
    }, 500);
    func(...args);
  };
};

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

const APP_COLOR = "#DE4A5B";
const SUCCESS_COLOR = "#10B981";
const BG_COLOR = "#FAFAFA";
const CARD_BG = "#FFFFFF";
const TEXT_PRIMARY = "#1F2937";
const TEXT_SECONDARY = "#6B7280";
const BORDER_COLOR = "#E5E7EB";
const LIGHT_RED_BG = "#FFF0F1";

const PRESET_AMOUNTS = ["20", "50", "100", "200", "500", "1000", "2000"];

export default function DonationsScreen() {
  const { user } = useUser();
  const { isDarkMode } = useTheme();

  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAmountFocused, setIsAmountFocused] = useState(false);
  const [isNameFocused, setIsNameFocused] = useState(false);

  // Custom Alert State
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState("");
  const [alertMessage, setAlertMessage] = useState("");

  // Payment Verification State
  const [verificationStatus, setVerificationStatus] = useState<
    "loading" | "success" | "failed" | null
  >(null);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(null);

  // INLINE VALIDATION LOGIC
  const numericAmount = parseFloat(amount);
  const isAmountEmpty = amount.trim() === "";
  const isValidAmount =
    !isAmountEmpty &&
    !isNaN(numericAmount) &&
    numericAmount >= 20 &&
    numericAmount <= 2000;

  let amountErrorMessage = "";
  if (!isAmountEmpty) {
    if (numericAmount < 20) {
      amountErrorMessage = "Minimum donation amount is ₱20.";
    } else if (numericAmount > 2000) {
      amountErrorMessage = "Maximum donation amount is ₱2000.";
    }
  }

  const showAlert = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  // Fallback: Listen for when the app comes back from the browser to verify the payment
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active" && pendingSessionId) {
        verifyPaymentStatus(pendingSessionId);
      }
    });
    return () => subscription.remove();
  }, [pendingSessionId]);

  const verifyPaymentStatus = async (sessionIdToVerify?: string) => {
    const sessionId = sessionIdToVerify || pendingSessionId;
    if (!sessionId) return;

    setVerificationStatus("loading");
    try {
      const response = await fetch(
        `${API_URL}/api/donations/verify/${sessionId}`,
        {
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
        },
      );

      const data = await response.json();

      if (data.isPaid) {
        setVerificationStatus("success");
        setPendingSessionId(null);
      } else {
        setVerificationStatus("failed");
      }
    } catch (error) {
      setVerificationStatus("failed");
    }
  };

  const handleDonate = async () => {
    if (!isValidAmount) return; // Prevent submission silently if button logic is bypassed

    setIsSubmitting(true);
    try {
      const email =
        user?.primaryEmailAddress?.emailAddress ||
        (await AsyncStorage.getItem("userEmail")) ||
        "";

      const finalName = name.trim() || user?.fullName || "Name";

      const response = await fetch(`${API_URL}/api/donations/create-checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          amount: numericAmount,
          email: email,
          name: finalName,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to initialize checkout");
      }

      const data = await response.json();

      if (data.success && data.checkoutUrl) {
        if (data.sessionId) setPendingSessionId(data.sessionId);

        // Clear the form fields
        setAmount("");
        setName("");

        // Show the verification modal behind the browser
        setVerificationStatus("loading");
        setShowVerificationModal(true);

        // Open PayMongo checkout in an in-app browser overlay
        await WebBrowser.openBrowserAsync(data.checkoutUrl);

        // The code below runs immediately after the user closes the in-app browser
        if (data.sessionId) {
          await verifyPaymentStatus(data.sessionId);
        }
      }
    } catch (error: any) {
      console.error("Donation Error:", error);
      showAlert(
        "Payment Failed",
        error.message ||
          "Could not connect to the payment gateway. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SafeAreaView
        style={[styles.container, isDarkMode && darkStyles.container]}
      >
        <View style={[styles.header, isDarkMode && darkStyles.header]}>
          <TouchableOpacity
            onPress={withPreventDoubleTap(() => router.back())}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={APP_COLOR} />
          </TouchableOpacity>
          <Text
            style={[styles.headerTitle, isDarkMode && darkStyles.textPrimary]}
          >
            Support AnchorAI
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, isDarkMode && darkStyles.card]}>
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.headerIconContainer,
                  { backgroundColor: isDarkMode ? "#3F1D24" : LIGHT_RED_BG },
                ]}
              >
                <Ionicons name="heart-outline" size={24} color={APP_COLOR} />
              </View>
              <View>
                <Text
                  style={[
                    styles.cardTitle,
                    isDarkMode && darkStyles.textPrimary,
                  ]}
                >
                  Make a Donation
                </Text>
                <Text
                  style={[
                    styles.cardSubtitle,
                    isDarkMode && darkStyles.textSecondary,
                  ]}
                >
                  Help us keep the servers running
                </Text>
              </View>
            </View>

            <Text
              style={[
                styles.sectionLabel,
                isDarkMode && darkStyles.textPrimary,
              ]}
            >
              Donation Amount <Text style={{ color: APP_COLOR }}>*</Text>
            </Text>

            <View style={styles.chipContainer}>
              {PRESET_AMOUNTS.map((preset) => {
                const isSelected = amount === preset;
                return (
                  <TouchableOpacity
                    key={preset}
                    style={[
                      styles.chip,
                      isSelected
                        ? { backgroundColor: APP_COLOR, borderColor: APP_COLOR }
                        : isDarkMode
                          ? darkStyles.chipUnselected
                          : styles.unselectedChip,
                    ]}
                    onPress={() => setAmount(preset)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected
                          ? { color: "#FFF" }
                          : isDarkMode
                            ? darkStyles.textSecondary
                            : { color: TEXT_SECONDARY },
                      ]}
                    >
                      ₱{preset}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              Amount (₱20-₱2000)
            </View>

            <View style={styles.inputWrapper}>
              <TextInput
                style={[
                  styles.input,
                  isDarkMode && darkStyles.input,
                  isAmountFocused && {
                    borderColor: isValidAmount ? SUCCESS_COLOR : APP_COLOR,
                  },
                  !!amountErrorMessage && { borderColor: APP_COLOR }, // Turn red if invalid
                ]}
                placeholder="Custom Amount (e.g. 150)"
                placeholderTextColor={isDarkMode ? "#64748B" : "#9CA3AF"}
                value={amount}
                onChangeText={(text) => setAmount(text.replace(/[^0-9]/g, ""))}
                keyboardType="numeric"
                onFocus={() => setIsAmountFocused(true)}
                onBlur={() => setIsAmountFocused(false)}
                maxLength={4}
              />

              {/* INLINE ERROR TEXT */}
              {!!amountErrorMessage && (
                <Text style={styles.errorText}>{amountErrorMessage}</Text>
              )}
            </View>

            <Text
              style={[
                styles.sectionLabel,
                isDarkMode && darkStyles.textPrimary,
              ]}
            >
              Name (Optional)
            </Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={[
                  styles.input,
                  isDarkMode && darkStyles.input,
                  isNameFocused && { borderColor: APP_COLOR },
                ]}
                placeholder="Name"
                placeholderTextColor={isDarkMode ? "#64748B" : "#9CA3AF"}
                value={name}
                onChangeText={setName}
                onFocus={() => setIsNameFocused(true)}
                onBlur={() => setIsNameFocused(false)}
                maxLength={50}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.submitButton,
              (!isValidAmount || isSubmitting) && styles.submitButtonDisabled,
            ]}
            onPress={handleDonate}
            disabled={!isValidAmount || isSubmitting}
          >
            <Text style={styles.submitButtonText}>
              {isSubmitting ? "Initializing Gateway…" : "Proceed to Payment"}
            </Text>
          </TouchableOpacity>

          <Text
            style={[
              styles.disclaimerText,
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            Payments are securely processed by Paymongo. You can pay via GCash,
            Maya or any Banks with our QRPh.
          </Text>
        </ScrollView>
      </SafeAreaView>

      {/* Loading overlay for checkout generation */}
      {isSubmitting && (
        <LoadingDots visible={isSubmitting} label="Securing Checkout..." />
      )}

      {/* Modals */}
      <CustomAlertModal
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setAlertVisible(false)}
      />
      <PaymentStatusModal
        visible={showVerificationModal}
        status={verificationStatus}
        onClose={() => setShowVerificationModal(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG_COLOR },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 15,
    paddingTop: Platform.OS === "android" ? 50 : 20,
    backgroundColor: CARD_BG,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    zIndex: 10,
  },
  backButton: { padding: 5 },
  headerTitle: {
    fontFamily: "Gabarito",
    fontSize: 18,
    fontWeight: "bold",
    color: TEXT_PRIMARY,
  },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 100 },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 24 },
  headerIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  cardTitle: {
    fontFamily: "Gabarito",
    fontSize: 18,
    fontWeight: "bold",
    color: TEXT_PRIMARY,
  },
  cardSubtitle: { fontFamily: "Gabarito", fontSize: 13, color: TEXT_SECONDARY },
  sectionLabel: {
    fontFamily: "Gabarito",
    fontSize: 15,
    fontWeight: "700",
    color: TEXT_PRIMARY,
    marginBottom: 10,
    marginTop: 4,
  },
  chipContainer: { flexDirection: "row", flexWrap: "wrap", marginBottom: 20 },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
    borderWidth: 1,
  },
  unselectedChip: { backgroundColor: "#F3F4F6", borderColor: "#E5E7EB" },
  chipText: { fontFamily: "Gabarito", fontSize: 14, fontWeight: "600" },
  inputWrapper: { marginBottom: 20 },
  input: {
    fontFamily: "Gabarito",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: TEXT_PRIMARY,
    backgroundColor: "#FFF",
  },
  // INLINE ERROR STYLING
  errorText: {
    fontFamily: "Gabarito",
    color: APP_COLOR,
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },
  submitButton: {
    backgroundColor: APP_COLOR,
    borderRadius: 30,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 24,
    marginBottom: 16,
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  submitButtonDisabled: { opacity: 0.5 },
  submitButtonText: {
    fontFamily: "Gabarito",
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  disclaimerText: {
    fontFamily: "Gabarito",
    textAlign: "center",
    fontSize: 12,
    color: TEXT_SECONDARY,
    paddingHorizontal: 10,
  },
});

const darkStyles = StyleSheet.create({
  container: { backgroundColor: "#0B1120" },
  header: { backgroundColor: "#1E293B", borderBottomColor: "#334155" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  card: { backgroundColor: "#1E293B", shadowColor: "#000" },
  input: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    color: "#F8FAFC",
  },
  chipUnselected: { backgroundColor: "#0F172A", borderColor: "#334155" },
});
