import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import ImageCropPicker from "react-native-image-crop-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import NetInfo from "@react-native-community/netinfo";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";
import CommunityBarangayPicker from "../../components/CommunityBarangayPicker";
import CommunityPostPhotoOption from "../../components/CommunityPostPhotoOption";
import CommunityPostSuccess from "../../components/CommunityPostSuccess";
import LoadingDots from "../../components/LoadingDots";
import CommunityPhotoSizeLimit from "../../components/CommunityPhotoSizeLimit";
import FileStoragePermission from "@/app/components/FileStoragePermission";
import CameraPermission from "@/app/components/CameraPermission";
import CommunityOfflineQueueModal from "../../components/CommunityOfflineQueueModal";
import PhotoAccessAlertModal from "@/app/components/PhotoAccessAlertModal";
import { hasAskedGalleryPermission } from "@/app/utils/galleryPermission";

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

const API_URL = `${process.env.EXPO_PUBLIC_MB}/api`;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export default function NewPostPage() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const { user } = useUser();

  const safeBack = withPreventDoubleTap(() => router.back());

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedBarangay, setSelectedBarangay] = useState("Select a Barangay");
  const [imagesUri, setImagesUri] = useState<string[]>([]);
  const [imagesBase64, setImagesBase64] = useState<string[]>([]);

  const [isBarangayPickerVisible, setIsBarangayPickerVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [sizeLimitModal, setSizeLimitModal] = useState({
    visible: false,
    title: "",
    message: "",
  });
  const [showFileStoragePermission, setShowFileStoragePermission] =
    useState(false);
  const [showPermissionAlert, setShowPermissionAlert] = useState(false);
  const [showCameraPermission, setShowCameraPermission] = useState(false);

  const resolveAccountDetails = async () => {
    const clerkEmail = user?.primaryEmailAddress?.emailAddress;
    const cachedEmail = await AsyncStorage.getItem("userEmail");
    const finalEmail = clerkEmail || cachedEmail || null;
    const cachedAccountId = await AsyncStorage.getItem("accountId");

    if (!finalEmail) return { accountId: cachedAccountId };

    try {
      const res = await fetch(
        `${API_URL}/accounts/by-email?email=${encodeURIComponent(finalEmail)}`,
        { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
      );
      const rawText = await res.text();
      const data = JSON.parse(rawText);
      if (data.success) {
        await AsyncStorage.setItem("accountId", String(data.data._id));
        return { accountId: data.data._id };
      }
      return { accountId: cachedAccountId };
    } catch (error) {
      return { accountId: cachedAccountId };
    }
  };

  const calculateTotalSize = (base64Array: string[]) => {
    return base64Array.reduce((total, b64) => {
      const base64Data = b64.includes(",") ? b64.split(",")[1] : b64;
      return total + base64Data.length * 0.75;
    }, 0);
  };

  const handlePickImage = async (useCamera: boolean) => {
    const alreadyAsked = await hasAskedGalleryPermission();
    if (!alreadyAsked) {
      setShowFileStoragePermission(true);
      return;
    }
    setShowPhotoOptions(false);
    const availableSlots = 5 - imagesUri.length;
    if (availableSlots <= 0)
      return Alert.alert(
        "Limit Reached",
        "You can only upload up to 5 photos.",
      );

    if (useCamera) {
      setShowCameraPermission(true);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      base64: true,
      quality: 0.2,
      allowsMultipleSelection: true,
      selectionLimit: availableSlots,
    });
    processPickedAssets(result, availableSlots);
  };
  const launchPostCamera = async () => {
    const availableSlots = 5 - imagesUri.length;
    const result = await ImagePicker.launchCameraAsync({
      base64: true,
      quality: 0.2,
      allowsEditing: true,
      aspect: [4, 3],
    });
    processPickedAssets(result, availableSlots);
  };

  const processPickedAssets = (result: any, availableSlots: number) => {
    if (!result.canceled && result.assets && result.assets.length > 0) {
      const newUris: string[] = [];
      const newBase64s: string[] = [];
      let skippedFiles = false;
      const assetsToAdd = result.assets.slice(0, availableSlots);
      let currentTotalSize = calculateTotalSize(imagesBase64);

      assetsToAdd.forEach((asset: any) => {
        let sizeInBytes = asset.fileSize;
        if (!sizeInBytes && asset.base64)
          sizeInBytes = asset.base64.length * 0.75;

        if (
          sizeInBytes &&
          currentTotalSize + sizeInBytes > MAX_FILE_SIZE_BYTES
        ) {
          skippedFiles = true;
          return;
        }
        currentTotalSize += sizeInBytes || 0;
        newUris.push(asset.uri);
        newBase64s.push(asset.base64 || "");
      });

      if (skippedFiles)
        setSizeLimitModal({
          visible: true,
          title: "File Too Large",
          message:
            "One or more selected images exceeded the 5MB limit and were skipped.",
        });
      if (newUris.length > 0) {
        setImagesUri((prev) => [...prev, ...newUris]);
        setImagesBase64((prev) => [...prev, ...newBase64s]);
      }
    }
  };

  const handleEditImage = async (indexToEdit: number) => {
    try {
      const croppedImage = await ImageCropPicker.openCropper({
        path: imagesUri[indexToEdit],
        width: 800,
        height: 800,
        cropping: true,
        includeBase64: true,
        mediaType: "photo",
        cropperToolbarTitle: "Edit Photo",
        cropperActiveWidgetColor: "#C53646",
        cropperToolbarColor: isDarkMode ? "#1E293B" : "#FFFFFF",
        cropperToolbarWidgetColor: isDarkMode ? "#FFFFFF" : "#0F172A",
        hideBottomControls: isDarkMode,
      });

      if (croppedImage) {
        let sizeInBytes =
          croppedImage.size ||
          (croppedImage.data ? croppedImage.data.length * 0.75 : 0);
        const oldBase64Data = imagesBase64[indexToEdit].includes(",")
          ? imagesBase64[indexToEdit].split(",")[1]
          : imagesBase64[indexToEdit];
        const currentTotalSize = calculateTotalSize(imagesBase64);

        if (
          sizeInBytes &&
          currentTotalSize - oldBase64Data.length * 0.75 + sizeInBytes >
            MAX_FILE_SIZE_BYTES
        ) {
          setSizeLimitModal({
            visible: true,
            title: "Size Limit Exceeded",
            message: "Saving this edit exceeds the 5MB limit.",
          });
          return;
        }

        const updatedUris = [...imagesUri];
        const updatedBase64s = [...imagesBase64];
        updatedUris[indexToEdit] = croppedImage.path;
        updatedBase64s[indexToEdit] =
          `data:${croppedImage.mime};base64,${croppedImage.data}`;
        setImagesUri(updatedUris);
        setImagesBase64(updatedBase64s);
      }
    } catch (error: any) {
      if (error.message !== "User cancelled image selection")
        Alert.alert("Cropping Error", "Something went wrong.");
    }
  };

  const removeImage = (indexToRemove: number) => {
    setImagesUri((prev) => prev.filter((_, index) => index !== indexToRemove));
    setImagesBase64((prev) =>
      prev.filter((_, index) => index !== indexToRemove),
    );
  };

  const handleSubmit = async () => {
    if (
      !title.trim() ||
      !description.trim() ||
      selectedBarangay === "Select a Barangay"
    ) {
      Alert.alert(
        "Missing Fields",
        "Please provide a headline, details, and select a barangay.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const { accountId } = await resolveAccountDetails();
      if (!accountId) {
        Alert.alert(
          "Submission Failed",
          "We couldn't verify your account. Please connect to the internet at least once to sync your profile.",
        );
        setIsSubmitting(false);
        return;
      }

      const payload = {
        accountId,
        barangay: selectedBarangay,
        title,
        description,
        images: imagesBase64,
        offlineId: Date.now().toString(),
      };

      const netInfo = await NetInfo.fetch();
      let isSuccess = false;

      if (netInfo.isConnected) {
        try {
          const response = await fetch(`${API_URL}/community/add`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify(payload),
          });

          if (response.ok) {
            const data = await response.json();
            if (data.success) {
              isSuccess = true;
              setShowSuccessModal(true);
            } else {
              Alert.alert(
                "Submission Failed",
                data.error || "An error occurred.",
              );
              setIsSubmitting(false);
              return;
            }
          } else {
            const errData = await response.json().catch(() => ({}));
            Alert.alert(
              "Server Error",
              errData.error || "Server unreachable or returned an error.",
            );
            setIsSubmitting(false);
            return;
          }
        } catch (err) {
          console.log("Fetch failed, falling back to offline queue:", err);
        }
      }

      if (!isSuccess) {
        const queueStr = await AsyncStorage.getItem("pending-community-adds");
        let queue = queueStr ? JSON.parse(queueStr) : [];

        const isDuplicate = queue.some(
          (item: any) =>
            item.title === payload.title &&
            item.description === payload.description,
        );

        if (!isDuplicate) {
          queue.push(payload);
          await AsyncStorage.setItem(
            "pending-community-adds",
            JSON.stringify(queue),
          );
        }

        setShowOfflineModal(true);
      }
    } catch (error: any) {
      Alert.alert("Submission Failed", error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseSuccess = withPreventDoubleTap(() => {
    setShowSuccessModal(false);
    router.back();
  });

  const handleCloseOffline = withPreventDoubleTap(() => {
    setShowOfflineModal(false);
    router.back();
  });

  const isFormValid =
    title.trim() &&
    description.trim() &&
    selectedBarangay !== "Select a Barangay";

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && darkStyles.container]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.closeButton, isDarkMode && darkStyles.cardBg]}
            onPress={safeBack}
          >
            <Ionicons
              name="close"
              size={24}
              color={isDarkMode ? "#F8FAFC" : "#333"}
            />
          </TouchableOpacity>
          <Text
            style={[styles.headerTitle, isDarkMode && darkStyles.textLight]}
          >
            Create Post
          </Text>
          <TouchableOpacity
            style={[
              styles.publishButton,
              (!isFormValid || isSubmitting) && styles.publishBtnDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!isFormValid || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={styles.publishText}>Publish</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text
            style={[styles.sectionLabel, isDarkMode && darkStyles.textLight]}
          >
            Photos ({imagesUri.length}/5)
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.photoScrollContainer}
            contentContainerStyle={{ paddingHorizontal: 10, paddingTop: 4 }}
          >
            {imagesUri.map((uri, index) => (
              <View key={index} style={styles.imagePreviewWrapper}>
                <Image source={{ uri }} style={styles.imagePreview} />
                <TouchableOpacity
                  style={styles.editImageBtn}
                  onPress={() => handleEditImage(index)}
                >
                  <Ionicons name="crop" size={18} color="#1E293B" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.removeImageBtn}
                  onPress={() => removeImage(index)}
                >
                  <Ionicons name="close-circle" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
            {imagesUri.length < 5 && (
              <TouchableOpacity
                style={[
                  styles.addPhotoSmallBtn,
                  isDarkMode && darkStyles.darkAccentWrapper,
                ]}
                onPress={() => setShowPhotoOptions(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="camera-outline" size={32} color="#C53646" />
                <Text style={styles.addPhotoSmallText}>Add Photo</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          <Text
            style={[
              styles.sectionLabel,
              isDarkMode && darkStyles.textLight,
              { marginTop: 15 },
            ]}
          >
            Select Barangay
          </Text>
          <TouchableOpacity
            style={[
              styles.softInput,
              isDarkMode && darkStyles.inputBg,
              {
                marginBottom: 25,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              },
            ]}
            onPress={() => setIsBarangayPickerVisible(true)}
            activeOpacity={0.8}
          >
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                paddingRight: 6,
                fontWeight: "500",
                color:
                  selectedBarangay !== "Select a Barangay"
                    ? isDarkMode
                      ? "#F8FAFC"
                      : "#0F172A"
                    : "#94A3B8",
                fontSize: 15,
              }}
            >
              {selectedBarangay}
            </Text>
            <Ionicons
              name="chevron-down"
              size={20}
              color={isDarkMode ? "#94A3B8" : "#64748B"}
            />
          </TouchableOpacity>

          <View style={styles.inputGroup}>
            <View style={styles.inputHeaderRow}>
              <Text
                style={[styles.inputLabel, isDarkMode && darkStyles.textLight]}
              >
                Headline
              </Text>
              <Text
                style={[styles.charCount, isDarkMode && darkStyles.textMuted]}
              >
                {title.length}/50
              </Text>
            </View>
            <TextInput
              style={[styles.softInput, isDarkMode && darkStyles.inputBg]}
              placeholder="E.g., Volunteers needed at the gym"
              placeholderTextColor="#94A3B8"
              value={title}
              onChangeText={setTitle}
              maxLength={50}
            />
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.inputHeaderRow}>
              <Text
                style={[styles.inputLabel, isDarkMode && darkStyles.textLight]}
              >
                Details
              </Text>
              <Text
                style={[styles.charCount, isDarkMode && darkStyles.textMuted]}
              >
                {description.length}/3000
              </Text>
            </View>
            <TextInput
              style={[
                styles.softInput,
                styles.textArea,
                isDarkMode && darkStyles.inputBg,
              ]}
              placeholder="Provide specific details..."
              placeholderTextColor="#94A3B8"
              multiline
              value={description}
              onChangeText={setDescription}
              maxLength={3000}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <CommunityOfflineQueueModal
        visible={showOfflineModal}
        onClose={handleCloseOffline}
      />

      <CommunityBarangayPicker
        visible={isBarangayPickerVisible}
        onClose={() => setIsBarangayPickerVisible(false)}
        onSelect={(brgy: string) => {
          setSelectedBarangay(brgy);
          setIsBarangayPickerVisible(false);
        }}
      />
      <CommunityPostPhotoOption
        visible={showPhotoOptions}
        onClose={() => setShowPhotoOptions(false)}
        onSelectCamera={() => handlePickImage(true)}
        onSelectGallery={() => handlePickImage(false)}
      />
      <CameraPermission
        visible={showCameraPermission}
        onRequestPermission={async () => {
          setShowCameraPermission(false);
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status === "granted") {
            launchPostCamera();
          } else {
            setShowFileStoragePermission(true);
          }
        }}
        onClose={() => setShowCameraPermission(false)}
      />
      <LoadingDots visible={isSubmitting} label="Publishing Post..." />
      <CommunityPostSuccess
        visible={showSuccessModal}
        onClose={handleCloseSuccess}
      />
      <CommunityPhotoSizeLimit
        visible={sizeLimitModal.visible}
        title={sizeLimitModal.title}
        message={sizeLimitModal.message}
        onClose={() =>
          setSizeLimitModal((prev) => ({ ...prev, visible: false }))
        }
      />

      <FileStoragePermission
        visible={showFileStoragePermission}
        onAllow={() => {
          setShowFileStoragePermission(false);
          setTimeout(async () => {
            await AsyncStorage.setItem("fileStoragePermissionAsked", "true");
            const availableSlots = 5 - imagesUri.length;
            const result = await ImagePicker.launchImageLibraryAsync({
              base64: true,
              quality: 0.2,
              allowsMultipleSelection: true,
              selectionLimit: availableSlots,
            });
            processPickedAssets(result, availableSlots);
          }, 500);
        }}
        onDeny={async () => {
          setShowFileStoragePermission(false);
          await AsyncStorage.setItem("fileStoragePermissionAsked", "false");
        }}
      />

      <PhotoAccessAlertModal
        visible={showPermissionAlert}
        onClose={() => setShowPermissionAlert(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 15,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#0F172A" },
  publishButton: {
    backgroundColor: "#C53646",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  publishBtnDisabled: { backgroundColor: "#94A3B8" },
  publishText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 14 },
  content: { paddingHorizontal: 20, paddingBottom: 120, paddingTop: 10 },
  photoScrollContainer: {
    flexDirection: "row",
    marginBottom: 15,
    paddingTop: 5,
    paddingBottom: 10,
  },
  imagePreviewWrapper: {
    marginRight: 15,
    position: "relative",
    marginBottom: 8,
  },
  imagePreview: {
    width: 100,
    height: 100,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    top: 8,
  },
  removeImageBtn: {
    position: "absolute",
    top: 0,
    right: -8,
    backgroundColor: "#FFF",
    borderRadius: 12,
  },
  addPhotoSmallBtn: {
    width: 100,
    height: 100,
    backgroundColor: "#FFF0F1",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderStyle: "dashed",
    borderWidth: 2,
    borderColor: "#FCA5A5",
    marginRight: 15,
    top: 8,
  },
  addPhotoSmallText: {
    fontSize: 12,
    color: "#C53646",
    fontWeight: "bold",
    marginTop: 4,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1E293B",
    marginBottom: 12,
  },
  inputGroup: { marginBottom: 20 },
  inputHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  inputLabel: { fontSize: 14, fontWeight: "600", color: "#475569" },
  charCount: { fontSize: 12, color: "#94A3B8" },
  softInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    color: "#0F172A",
  },
  textArea: { height: 120, textAlignVertical: "top", paddingTop: 16 },
  editImageBtn: {
    position: "absolute",
    top: 0,
    left: -8,
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  },
});

const darkStyles = StyleSheet.create({
  container: { backgroundColor: "#0B1120" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  cardBg: {
    backgroundColor: "#1E293B",
    borderColor: "#334155",
    borderWidth: 1,
  },
  inputBg: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderWidth: 1,
    color: "#F8FAFC",
  },
  darkAccentWrapper: { backgroundColor: "#2A161A", borderColor: "#C53646" },
});
