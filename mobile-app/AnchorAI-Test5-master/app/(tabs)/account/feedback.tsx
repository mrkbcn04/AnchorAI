import { useUser } from "@clerk/clerk-expo";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import FeedbackSubmitted from "../../components/FeedbackSubmitted";
import LoadingDots from "../../components/LoadingDots";
import FileStoragePermission from "@/app/components/FileStoragePermission";
import PhotoAccessAlertModal from "@/app/components/PhotoAccessAlertModal";
import { hasAskedGalleryPermission } from "@/app/utils/galleryPermission";
import { useTheme } from "../../../context/ThemeContext";

// --- DEBOUNCE LOGIC ---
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

const APP_COLOR = "#DF475A";
const APP_COLOR_DARK = "#9A1F2E";
const SUCCESS_COLOR = "#10B981";

// ─── Bouncy 3D button ────────────────────────────
function BouncyButton({
  onPress,
  faceColor,
  edgeColor,
  depth = 6,
  radius = 30,
  disabled,
  style,
  faceStyle,
  children,
}: {
  onPress: () => void;
  faceColor: string;
  edgeColor: string;
  depth?: number;
  radius?: number;
  disabled?: boolean;
  style?: any;
  faceStyle?: any;
  children: React.ReactNode;
}) {
  const press = useRef(new Animated.Value(0)).current;

  const animateTo = (toValue: 0 | 1) => {
    Animated.spring(press, {
      toValue,
      useNativeDriver: true,
      speed: toValue === 1 ? 70 : 24,
      bounciness: toValue === 1 ? 0 : 18,
    }).start();
  };

  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
      style={[{ paddingBottom: depth, opacity: disabled ? 0.6 : 1 }, style]}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: depth,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: edgeColor,
          borderRadius: radius,
        }}
      />
      <Animated.View
        style={[
          {
            backgroundColor: faceColor,
            borderRadius: radius,
            transform: [{ translateY }],
          },
          faceStyle,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

export default function FeedbackScreen() {
  const { user, isLoaded: isClerkLoaded } = useUser();
  const { isDarkMode } = useTheme();

  const sheetBgColor = isDarkMode ? "#1E293B" : "#FAFAFA";
  const cardBgColor = isDarkMode ? "#0F172A" : "#FFFFFF";
  const mainTextColor = isDarkMode ? "#F8FAFC" : "#1F2937";
  const subTextColor = isDarkMode ? "#94A3B8" : "#6B7280";
  const dividerColor = isDarkMode ? "#334155" : "#E5E7EB";
  const inputBgColor = isDarkMode ? "#0F172A" : "#FFFFFF";
  const bgCircleColor = isDarkMode
    ? "rgba(240, 112, 127, 0.10)"
    : "rgba(197, 54, 70, 0.07)";
  const bgCircleAltColor = isDarkMode
    ? "rgba(148, 163, 184, 0.07)"
    : "rgba(197, 54, 70, 0.04)";

  const styles = useMemo(
    () =>
      createStyles({
        isDarkMode,
        sheetBgColor,
        cardBgColor,
        mainTextColor,
        subTextColor,
        dividerColor,
        inputBgColor,
      }),
    [isDarkMode],
  );

  const [feedbackType, setFeedbackType] = useState("Bug Report");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [timeLeft, setTimeLeft] = useState("");
  const [isCounterLoading, setIsCounterLoading] = useState(true);
  const [reportCount, setReportCount] = useState(0);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showFileStoragePermission, setShowFileStoragePermission] =
    useState(false);
  const [showPermissionAlert, setShowPermissionAlert] = useState(false);

  const [isSubjectFocused, setIsSubjectFocused] = useState(false);
  const [isDetailsFocused, setIsDetailsFocused] = useState(false);

  const feedbackTypes = [
    "Bug Report",
    "Feature Request",
    "Complaint",
    "Question",
    "Compliment",
    "System Issue",
  ];

  // Floating circles
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateFloat = (
      val: Animated.Value,
      duration: number,
      translateY: number,
    ) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: translateY,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(val, { toValue: 0, duration, useNativeDriver: true }),
        ]),
      ).start();
    };
    animateFloat(circle1Anim, 4000, -10);
    animateFloat(circle2Anim, 5000, 15);
    animateFloat(circle3Anim, 4500, -12);
  }, []);

  const getAccountId = async (): Promise<string | null> => {
    const stored = await AsyncStorage.getItem("accountId");
    if (stored) return stored;
    if (user?.id) return user.id;
    const cached = await AsyncStorage.getItem("cached_clerk_uid");
    if (cached) return cached;
    return null;
  };

  useFocusEffect(
    useCallback(() => {
      if (!isClerkLoaded) return;
      const loadCounter = async () => {
        setIsCounterLoading(true);
        try {
          const accountId = await getAccountId();
          if (!accountId) {
            setReportCount(0);
            return;
          }
          const today = new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Manila",
          });
          const response = await fetch(
            `${API_URL}/api/feedback-count?accountId=${accountId}&date=${today}`,
            { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
          );
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const data = await response.json();
          setReportCount(data.count ?? 0);
        } catch (error) {
          console.error("Failed to load feedback count:", error);
          setReportCount(0);
        } finally {
          setIsCounterLoading(false);
        }
      };
      loadCounter();
    }, [isClerkLoaded, user]),
  );

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const midnight = new Date();
      midnight.setDate(now.getDate() + 1);
      midnight.setHours(0, 0, 0, 0);
      const diff = midnight.getTime() - now.getTime();
      if (diff <= 0) {
        setTimeLeft("00:00:00");
        return;
      }
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft(
        `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
      );
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const handlePickImage = async () => {
    if (attachments.length >= 5) {
      Alert.alert("Limit Reached", "You can only attach up to 5 images.");
      return;
    }

    const alreadyAsked = await hasAskedGalleryPermission();
    if (!alreadyAsked) {
      setShowFileStoragePermission(true);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, // Enables the native cropper
      aspect: [3, 4], // Matches your previous custom crop aspect ratio
      quality: 1,
    });

    if (!result.canceled && result.assets[0].uri) {
      setLoadingLabel("Processing Image...");
      setIsSubmitting(true);

      try {
        const manipResult = await ImageManipulator.manipulateAsync(
          result.assets[0].uri,
          [{ resize: { width: 1080 } }],
          {
            compress: 0.8,
            format: ImageManipulator.SaveFormat.JPEG,
            base64: true,
          },
        );

        if (manipResult.base64) {
          setAttachments((prev) => [
            ...prev,
            `data:image/jpeg;base64,${manipResult.base64}`,
          ]);
        }
      } catch (error) {
        Alert.alert("Error", "Failed to process image.");
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const removeAttachment = (indexToRemove: number) => {
    setAttachments((prev) =>
      prev.filter((_, index) => index !== indexToRemove),
    );
  };

  const handleSubmit = async () => {
    if (subject.trim().length < 8 || details.trim().length < 50) {
      Alert.alert(
        "Error",
        "Please meet the minimum character requirements for the subject and details.",
      );
      return;
    }
    if (reportCount >= 5) {
      Alert.alert(
        "Limit Reached",
        "You have reached your daily limit of 5 reports.",
      );
      return;
    }
    setLoadingLabel("Submitting...");
    setIsSubmitting(true);
    try {
      const accountId = await getAccountId();
      if (!accountId) {
        Alert.alert(
          "Error",
          "Could not identify your account. Please log in again.",
        );
        return;
      }
      const email =
        user?.primaryEmailAddress?.emailAddress ||
        (await AsyncStorage.getItem("userEmail"));
      const response = await fetch(`${API_URL}/api/submit-feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          accountId,
          email,
          type: feedbackType,
          subject,
          details,
          attachments,
          status: "pending",
        }),
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Server Rejected Feedback:", errorText);
        throw new Error(errorText || "Failed to submit feedback");
      }
      try {
        const freshAccountId = await getAccountId();
        if (freshAccountId) {
          const today = new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Manila",
          });
          const countRes = await fetch(
            `${API_URL}/api/feedback-count?accountId=${freshAccountId}&date=${today}`,
            { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
          );
          if (countRes.ok) {
            const countData = await countRes.json();
            setReportCount(countData.count ?? reportCount + 1);
          } else {
            setReportCount((prev) => prev + 1);
          }
        }
      } catch {
        setReportCount((prev) => prev + 1);
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setShowSuccessModal(true);
      setSubject("");
      setDetails("");
      setAttachments([]);
    } catch (error: any) {
      console.error("Submit Feedback Error:", error);
      Alert.alert(
        "Submission Failed",
        error.message || "Could not submit feedback. Please try again later.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessClose = withPreventDoubleTap(() => {
    setShowSuccessModal(false);
    router.back();
  });

  const isLimitReached = reportCount >= 5;
  const isSubjectValid = subject.trim().length >= 8;
  const isDetailsValid = details.trim().length >= 50;
  const hasMetRequirements = isSubjectValid && isDetailsValid;
  const isSubmitDisabled =
    isLimitReached || isSubmitting || !hasMetRequirements;
  const [showScrollHint, setShowScrollHint] = useState(true);

  const currentBannerBg = isCounterLoading
    ? isDarkMode
      ? "#1E293B"
      : "#F3F4F6"
    : isLimitReached
      ? isDarkMode
        ? "#3F1D24"
        : "#FFF0F1"
      : isDarkMode
        ? "#14532D"
        : "#ECFDF5";
  const currentBannerBorder = isCounterLoading
    ? isDarkMode
      ? "#334155"
      : "#E5E7EB"
    : isLimitReached
      ? isDarkMode
        ? "#7C2D12"
        : "#FECDD3"
      : isDarkMode
        ? "#166534"
        : "#A7F3D0";
  const currentBannerColor = isCounterLoading
    ? isDarkMode
      ? "#64748B"
      : "#9CA3AF"
    : isLimitReached
      ? APP_COLOR
      : SUCCESS_COLOR;
  const progressWidth = isCounterLoading ? "0%" : `${(reportCount / 5) * 100}%`;
  const progressTrackColor = isCounterLoading
    ? "rgba(156,163,175,0.15)"
    : isLimitReached
      ? "rgba(223, 71, 90, 0.15)"
      : "rgba(16, 185, 129, 0.15)";

  return (
    <>
      <SafeAreaView style={styles.container}>
        <FeedbackSubmitted
          visible={showSuccessModal}
          onClose={handleSuccessClose}
        />

        {/* BACKGROUND CIRCLES */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Animated.View
            style={[
              styles.pageCircle,
              styles.pageCircle1,
              {
                backgroundColor: bgCircleColor,
                transform: [{ translateY: circle1Anim }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pageCircle,
              styles.pageCircle2,
              {
                backgroundColor: bgCircleAltColor,
                transform: [{ translateY: circle2Anim }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pageCircle,
              styles.pageCircle3,
              {
                backgroundColor: bgCircleColor,
                transform: [{ translateY: circle3Anim }],
              },
            ]}
          />
        </View>

        <View style={styles.header}>
          <TouchableOpacity
            onPress={withPreventDoubleTap(() => router.back())}
            style={styles.iconButton}
          >
            <Ionicons name="arrow-back" size={20} color={mainTextColor} />
          </TouchableOpacity>
          <View style={{ marginLeft: 14 }}>
            <Text style={styles.headerTitle}>Send Feedback</Text>
            <View style={styles.titleLine} />
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.banner,
              {
                backgroundColor: currentBannerBg,
                borderColor: currentBannerBorder,
              },
            ]}
          >
            <View style={styles.bannerHeader}>
              <View style={styles.bannerTitleContainer}>
                <Ionicons
                  name="information-circle-outline"
                  size={24}
                  color={currentBannerColor}
                />
                <Text
                  style={[styles.bannerTitle, { color: currentBannerColor }]}
                >
                  Daily Report Limit
                </Text>
              </View>
              <View
                style={[
                  styles.limitBadge,
                  { backgroundColor: currentBannerColor },
                ]}
              >
                <Text style={styles.limitBadgeText}>
                  {isCounterLoading ? "…" : `${5 - reportCount} left`}
                </Text>
              </View>
            </View>
            <Text
              style={[styles.bannerSubtitle, { color: currentBannerColor }]}
            >
              {isCounterLoading
                ? "Checking your reports…"
                : `${reportCount}/5 reports used today`}
            </Text>
            <View
              style={[
                styles.progressBarTrack,
                { backgroundColor: progressTrackColor },
              ]}
            >
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: progressWidth as any,
                    backgroundColor: currentBannerColor,
                  },
                ]}
              />
            </View>
            <View style={styles.bannerFooter}>
              {!isCounterLoading && reportCount > 0 ? (
                <View style={styles.resetTimeContainer}>
                  <Ionicons
                    name="time-outline"
                    size={16}
                    color={currentBannerColor}
                  />
                  <Text
                    style={[
                      styles.resetTimeText,
                      { color: currentBannerColor },
                    ]}
                  >
                    Resets in: {timeLeft}
                  </Text>
                </View>
              ) : (
                <View />
              )}
              <TouchableOpacity
                style={[
                  styles.viewReportsBtn,
                  isDarkMode && {
                    borderColor: "rgba(255,255,255,0.1)",
                    backgroundColor: "rgba(255,255,255,0.05)",
                  },
                ]}
                onPress={withPreventDoubleTap(() =>
                  router.push("/(tabs)/account/view-feedback"),
                )}
              >
                <Text
                  style={[
                    styles.viewReportsText,
                    { color: currentBannerColor },
                  ]}
                >
                  View Reports
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.headerIconContainer,
                  { backgroundColor: isDarkMode ? "#3F1D24" : "#FFF0F1" },
                ]}
              >
                <Ionicons
                  name="chatbox-ellipses-outline"
                  size={24}
                  color={APP_COLOR}
                />
              </View>
              <View>
                <Text style={styles.cardTitle}>Send Feedback</Text>
                <Text style={styles.cardSubtitle}>Help us improve</Text>
              </View>
            </View>

            <Text style={styles.sectionLabel}>
              What type of feedback? <Text style={{ color: APP_COLOR }}>*</Text>
            </Text>
            <View style={styles.chipScrollWrapper}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipScrollArea}
                contentContainerStyle={styles.chipContainer}
                onScroll={({ nativeEvent }) => {
                  const { layoutMeasurement, contentOffset, contentSize } =
                    nativeEvent;
                  const isAtEnd =
                    contentOffset.x + layoutMeasurement.width >=
                    contentSize.width - 8;
                  setShowScrollHint(!isAtEnd);
                }}
                scrollEventThrottle={16}
              >
                {feedbackTypes.map((type) => {
                  const isSelected = feedbackType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.chip,
                        isSelected
                          ? {
                              backgroundColor: APP_COLOR,
                              borderColor: APP_COLOR,
                            }
                          : styles.unselectedChip,
                      ]}
                      onPress={() => setFeedbackType(type)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isSelected
                            ? { color: "#FFF" }
                            : { color: subTextColor },
                        ]}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              {showScrollHint && (
                <View style={styles.scrollFadeOverlay} pointerEvents="none">
                  <View style={[styles.scrollFadeLayer, { opacity: 0.15 }]} />
                  <View
                    style={[
                      styles.scrollFadeLayer,
                      { opacity: 0.35, left: 12 },
                    ]}
                  />
                  <View
                    style={[styles.scrollFadeLayer, { opacity: 0.6, left: 24 }]}
                  />
                  <View style={styles.scrollChevronContainer}>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={isDarkMode ? "#94A3B8" : "#6B7280"}
                    />
                  </View>
                </View>
              )}
            </View>

            <Text style={styles.sectionLabel}>
              Subject <Text style={{ color: APP_COLOR }}>*</Text>
            </Text>
            <Text style={styles.helperText}>
              Brief summary (min 8 characters)
            </Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={[
                  styles.input,
                  styles.subjectArea,
                  isSubjectFocused && {
                    borderColor: isSubjectValid ? SUCCESS_COLOR : APP_COLOR,
                  },
                ]}
                placeholder="e.g., App crashes when uploading"
                placeholderTextColor={isDarkMode ? "#64748B" : "#9CA3AF"}
                value={subject}
                onChangeText={setSubject}
                onFocus={() => setIsSubjectFocused(true)}
                onBlur={() => setIsSubjectFocused(false)}
                maxLength={100}
                multiline
                textAlignVertical="top"
              />
              <Text style={styles.charCount}>{subject.length}/100</Text>
            </View>

            <Text style={styles.sectionLabel}>
              Details <Text style={{ color: APP_COLOR }}>*</Text>
            </Text>
            <Text style={styles.helperText}>
              Please provide details (min 50 characters)
            </Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  isDetailsFocused && {
                    borderColor: isDetailsValid ? SUCCESS_COLOR : APP_COLOR,
                  },
                ]}
                placeholder="Describe what happened, when, and steps to reproduce..."
                placeholderTextColor={isDarkMode ? "#64748B" : "#9CA3AF"}
                value={details}
                onChangeText={setDetails}
                onFocus={() => setIsDetailsFocused(true)}
                onBlur={() => setIsDetailsFocused(false)}
                multiline
                textAlignVertical="top"
                maxLength={1000}
              />
              <Text style={styles.charCount}>{details.length}/1000</Text>
            </View>

            <View style={styles.attachmentsBox}>
              <View style={styles.attachmentHeader}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Feather name="paperclip" size={18} color={APP_COLOR} />
                  <Text style={styles.attachmentTitle}>
                    Attachments (Optional)
                  </Text>
                </View>
                <View style={[styles.badge, { backgroundColor: APP_COLOR }]}>
                  <Text style={styles.badgeText}>{attachments.length}/5</Text>
                </View>
              </View>

              <Text style={styles.attachmentSubtitle}>
                Add images to help us understand
              </Text>
              <View style={styles.infoRow}>
                <Ionicons
                  name="image-outline"
                  size={14}
                  color={isDarkMode ? "#94A3B8" : "#6B7280"}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.attachmentInfo}>
                  Images Only: Max 5MB per file
                </Text>
              </View>

              {attachments.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.previewContainer}
                >
                  {attachments.map((uri, index) => (
                    <View key={index} style={styles.thumbnailWrapper}>
                      <Image source={{ uri }} style={styles.thumbnail} />
                      <TouchableOpacity
                        style={styles.removeThumbnailBtn}
                        onPress={() => removeAttachment(index)}
                      >
                        <Ionicons name="close" size={14} color="#FFF" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              )}

              {attachments.length < 5 && (
                <TouchableOpacity
                  style={styles.uploadArea}
                  onPress={handlePickImage}
                >
                  <Ionicons
                    name="cloud-upload-outline"
                    size={32}
                    color={APP_COLOR}
                  />
                  <Text style={[styles.uploadText, { color: APP_COLOR }]}>
                    Tap to upload files
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <BouncyButton
            onPress={handleSubmit}
            disabled={isSubmitDisabled}
            faceColor={APP_COLOR}
            edgeColor={APP_COLOR_DARK}
            depth={6}
            radius={30}
            style={{ marginTop: 8 }}
            faceStyle={styles.submitButtonFace}
          >
            <Text style={styles.submitButtonText}>
              {isLimitReached
                ? "Limit Reached"
                : isSubmitting
                  ? "Submitting…"
                  : !hasMetRequirements
                    ? "Fill Required Fields"
                    : "Submit Feedback"}
            </Text>
          </BouncyButton>
        </ScrollView>

        <FileStoragePermission
          visible={showFileStoragePermission}
          onAllow={() => {
            setShowFileStoragePermission(false);
            setTimeout(async () => {
              await AsyncStorage.setItem("fileStoragePermissionAsked", "true");
              await handlePickImage();
            }, 500);
          }}
          onDeny={async () => {
            setShowFileStoragePermission(false);
            await AsyncStorage.removeItem("fileStoragePermissionAsked");
          }}
        />

        <PhotoAccessAlertModal
          visible={showPermissionAlert}
          onClose={() => setShowPermissionAlert(false)}
        />
      </SafeAreaView>
      {isSubmitting && (
        <LoadingDots visible={isSubmitting} label={loadingLabel} />
      )}
    </>
  );
}

const createStyles = (c: {
  isDarkMode: boolean;
  sheetBgColor: string;
  cardBgColor: string;
  mainTextColor: string;
  subTextColor: string;
  dividerColor: string;
  inputBgColor: string;
}) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.sheetBgColor },
    pageCircle: { position: "absolute", borderRadius: 999 },
    pageCircle1: { width: 260, height: 260, top: 120, right: -110 },
    pageCircle2: { width: 200, height: 200, top: 480, left: -90 },
    pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },

    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingTop: 56,
      paddingBottom: 10,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.cardBgColor,
      borderWidth: 1,
      borderColor: c.dividerColor,
      justifyContent: "center",
      alignItems: "center",
    },
    headerTitle: {
      fontFamily: "Gabarito",
      fontSize: 24,
      fontWeight: "bold",
      color: c.mainTextColor,
    },
    titleLine: {
      width: 44,
      height: 4,
      backgroundColor: APP_COLOR,
      marginTop: 6,
      borderRadius: 2,
    },

    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 120,
    },
    banner: { borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1 },
    bannerHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    bannerTitleContainer: { flexDirection: "row", alignItems: "center" },
    bannerTitle: { fontWeight: "bold", fontSize: 15, marginLeft: 8 },
    limitBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12 },
    limitBadgeText: { color: "#FFF", fontWeight: "bold", fontSize: 11 },
    bannerSubtitle: { marginBottom: 12, fontSize: 13 },
    progressBarTrack: {
      height: 6,
      borderRadius: 3,
      width: "100%",
      marginBottom: 16,
    },
    progressBarFill: { height: "100%", borderRadius: 3 },
    bannerFooter: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
    },
    resetTimeContainer: { flexDirection: "row", alignItems: "center" },
    resetTimeText: { marginLeft: 6, fontSize: 12, fontWeight: "500" },
    viewReportsBtn: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      backgroundColor: "rgba(255, 255, 255, 0.5)",
      borderRadius: 8,
      borderWidth: 1,
      borderColor: "rgba(0,0,0,0.05)",
    },
    viewReportsText: { fontSize: 12, fontWeight: "bold" },
    card: {
      backgroundColor: c.cardBgColor,
      borderRadius: 16,
      padding: 20,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    cardHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 24,
    },
    headerIconContainer: {
      width: 48,
      height: 48,
      borderRadius: 12,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 16,
    },
    cardTitle: { fontSize: 18, fontWeight: "bold", color: c.mainTextColor },
    cardSubtitle: { fontSize: 13, color: c.subTextColor },
    sectionLabel: {
      fontSize: 15,
      fontWeight: "700",
      color: c.mainTextColor,
      marginBottom: 10,
      marginTop: 4,
    },
    helperText: {
      fontSize: 12,
      color: c.subTextColor,
      marginBottom: 8,
      marginTop: -4,
    },
    chipScrollWrapper: { position: "relative", marginBottom: 20 },
    chipScrollArea: { marginHorizontal: -20 },
    chipContainer: { flexDirection: "row", paddingHorizontal: 20 },
    scrollFadeOverlay: {
      position: "absolute",
      right: -20,
      top: 0,
      bottom: 0,
      width: 64,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
    },
    scrollFadeLayer: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      right: 0,
      backgroundColor: c.cardBgColor,
    },
    scrollChevronContainer: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: c.isDarkMode ? "#334155" : "#F3F4F6",
      borderWidth: 1,
      borderColor: c.dividerColor,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 4,
      shadowColor: "#000",
      shadowOffset: { width: -2, height: 0 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    },
    chip: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 20,
      marginRight: 10,
      borderWidth: 1,
    },
    unselectedChip: {
      backgroundColor: c.isDarkMode ? "#0F172A" : "#F3F4F6",
      borderColor: c.isDarkMode ? "#334155" : "#E5E7EB",
    },
    chipText: { fontSize: 13, fontWeight: "600" },
    inputWrapper: { marginBottom: 20 },
    input: {
      borderWidth: 1,
      borderColor: c.dividerColor,
      borderRadius: 10,
      padding: 14,
      fontSize: 15,
      color: c.mainTextColor,
      backgroundColor: c.inputBgColor,
    },
    textArea: { height: 120, textAlignVertical: "top" },
    subjectArea: { height: 70, textAlignVertical: "top" },
    charCount: {
      alignSelf: "flex-end",
      fontSize: 11,
      color: c.subTextColor,
      marginTop: 4,
      marginRight: 4,
    },
    attachmentsBox: {
      backgroundColor: c.isDarkMode ? "#0F172A" : "#F8FAFC",
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: c.isDarkMode ? "#334155" : "#F1F5F9",
    },
    attachmentHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    attachmentTitle: {
      fontSize: 14,
      fontWeight: "600",
      color: c.mainTextColor,
      marginLeft: 8,
    },
    badge: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: 10 },
    badgeText: { color: "#FFF", fontSize: 10, fontWeight: "bold" },
    attachmentSubtitle: {
      fontSize: 13,
      color: c.subTextColor,
      marginBottom: 2,
    },
    infoRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
    attachmentInfo: { fontSize: 11, color: c.subTextColor },
    previewContainer: { marginBottom: 12, flexDirection: "row" },
    thumbnailWrapper: { position: "relative", marginRight: 12 },
    thumbnail: {
      width: 70,
      height: 70,
      borderRadius: 8,
      backgroundColor: c.isDarkMode ? "#334155" : "#E5E7EB",
    },
    removeThumbnailBtn: {
      position: "absolute",
      top: -6,
      right: -6,
      backgroundColor: "rgba(0,0,0,0.6)",
      borderRadius: 12,
      padding: 2,
    },
    uploadArea: {
      borderWidth: 1.5,
      borderColor: c.isDarkMode ? "#334155" : "#CBD5E1",
      borderRadius: 12,
      borderStyle: "dashed",
      padding: 20,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: c.isDarkMode ? "#0F172A" : "#FFF",
    },
    uploadText: { fontSize: 14, fontWeight: "600", marginTop: 8 },

    submitButtonFace: {
      flexDirection: "row",
      paddingVertical: 15,
      alignItems: "center",
      justifyContent: "center",
    },
    submitButtonText: {
      fontFamily: "Gabarito",
      fontSize: 16,
      color: "#FFFFFF",
      fontWeight: "bold",
    },
  });
