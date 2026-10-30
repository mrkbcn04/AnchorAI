import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  ImageSourcePropType,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "../../context/ThemeContext";

const { width } = Dimensions.get("window");

const API_BASE = `${process.env.EXPO_PUBLIC_MB}/api/evacuation-centers`;
const HF_TOKEN = `Bearer ${process.env.EXPO_PUBLIC_AK}`;

interface EvacuationCenter {
  id: string;
  name: string;
  address: string;
  fullAddress: string;
  latitude: number;
  longitude: number;
  image: any;
  walkingTime?: number;
  drivingTime?: number;
  distance?: number;
  type:
    | "Barangay Hall"
    | "Basketball Court"
    | "Elementary School"
    | "Daycare Center"
    | "Evacuation Camp";
  municipality: string;
  imageUrl?: ImageSourcePropType;
}

interface Props {
  visible: boolean;
  center: EvacuationCenter | null;
  onClose: () => void;
  onSetDestination: () => void;
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  "Barangay Hall": { bg: "#FDECEA", text: "#C44D56" },
  "Basketball Court": { bg: "#EAF2FF", text: "#3A7BD5" },
  "Elementary School": { bg: "#E8F5E9", text: "#2E7D32" },
  "Daycare Center": { bg: "#FFF8E1", text: "#F57F17" },
  "Evacuation Camp": { bg: "#F3E5F5", text: "#6A1B9A" },
};

export default function EvacuationCenterModal({
  visible,
  center,
  onClose,
  onSetDestination,
}: Props) {
  const { isDarkMode } = useTheme();

  const [fetchedImage, setFetchedImage] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [isTimeoutReached, setIsTimeoutReached] = useState(false);

  // ✅ Handle 15-second Timeout
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    if (visible) {
      setIsTimeoutReached(false);
      timeoutId = setTimeout(() => {
        setIsTimeoutReached(true);
      }, 15000);
    } else {
      setIsTimeoutReached(false);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [visible]);

  useEffect(() => {
    setFetchedImage(null);
    if (!visible || !center?.id) return;

    let imgStr = null;
    if (center.image) {
      if (typeof center.image === "string") {
        imgStr = center.image;
      } else if (typeof center.image === "object" && center.image.uri) {
        imgStr = center.image.uri;
      }
    }

    if (imgStr && (imgStr.startsWith("http") || imgStr.startsWith("data:"))) {
      setFetchedImage(imgStr);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const fetchImage = async () => {
      setImageLoading(true);
      try {
        const res = await fetch(`${API_BASE}/${center.id}/image`, {
          headers: { Authorization: HF_TOKEN },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        let fetchedImgStr = data.image;
        if (typeof fetchedImgStr === "object" && fetchedImgStr?.uri) {
          fetchedImgStr = fetchedImgStr.uri;
        }

        if (!cancelled) setFetchedImage(fetchedImgStr || "");
      } catch (err: any) {
        if (err.name === "AbortError") return;
        if (!cancelled) setFetchedImage("");
      } finally {
        if (!cancelled) setImageLoading(false);
      }
    };

    fetchImage();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [visible, center?.id, center?.image]);

  if (!center) return null;

  const typeColor = TYPE_COLORS[center.type] ?? { bg: "#F0F0F0", text: "#555" };
  const distanceLabel =
    center.distance != null ? `${center.distance.toFixed(1)} km` : "– km";

  const distanceNum = center.distance || 0;
  const calculatedWalkingTime = Math.ceil((distanceNum / 5) * 60);
  const calculatedDrivingTime = Math.ceil((distanceNum / 40) * 60);

  const imageSource: any = fetchedImage
    ? { uri: fetchedImage }
    : {
        uri: "https://via.placeholder.com/400x150/EEEEEE/999999?text=Evacuation+Center",
      };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      />

      <View style={[styles.topSheet, isDarkMode && darkStyles.topSheet]}>
        <View style={styles.imageWrapper}>
          {imageLoading ? (
            <View
              style={[
                styles.imagePlaceholder,
                isDarkMode && darkStyles.imagePlaceholder,
              ]}
            >
              <ActivityIndicator size="large" color="#C44D56" />
              <Text
                style={[
                  styles.imagePlaceholderText,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Loading photo...
              </Text>
            </View>
          ) : (
            <Image
              source={imageSource}
              style={styles.coverImage}
              resizeMode="cover"
            />
          )}
          <TouchableOpacity
            style={[styles.closeButton, isDarkMode && darkStyles.closeButton]}
            onPress={onClose}
          >
            <Ionicons
              name="close"
              size={22}
              color={isDarkMode ? "#F8FAFC" : "#555"}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.contentContainer}>
          <View
            style={[
              styles.typeBadge,
              { backgroundColor: isDarkMode ? "#334155" : typeColor.bg },
            ]}
          >
            <Ionicons
              name="business-outline"
              size={12}
              color={isDarkMode ? "#F8FAFC" : typeColor.text}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.typeBadgeText,
                { color: isDarkMode ? "#F8FAFC" : typeColor.text },
              ]}
            >
              {center.type}
            </Text>
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            {center.name}
          </Text>
          <Text
            style={[styles.address, isDarkMode && darkStyles.textSecondary]}
            numberOfLines={2}
          >
            {center.fullAddress}
          </Text>

          <View
            style={[styles.distanceRow, isDarkMode && darkStyles.distanceRow]}
          >
            <View style={styles.distanceItem}>
              <Ionicons name="navigate-outline" size={15} color="#C44D56" />
              <Text
                style={[
                  styles.distanceText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                {distanceLabel}
              </Text>
              <Text
                style={[
                  styles.distanceSubLabel,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                (displacement)
              </Text>
            </View>
            <View style={[styles.divider, isDarkMode && darkStyles.divider]} />
            <View style={styles.distanceItem}>
              <Ionicons
                name="walk-outline"
                size={15}
                color={isDarkMode ? "#94A3B8" : "#555"}
              />
              <Text
                style={[
                  styles.distanceText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                {calculatedWalkingTime} min walk
              </Text>
            </View>
            <View style={[styles.divider, isDarkMode && darkStyles.divider]} />
            <View style={styles.distanceItem}>
              <Ionicons
                name="car-outline"
                size={15}
                color={isDarkMode ? "#94A3B8" : "#555"}
              />
              <Text
                style={[
                  styles.distanceText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                {calculatedDrivingTime} min drive
              </Text>
            </View>
          </View>

          {/* ✅ Timeout UI elements rendered after 15 seconds */}
          {isTimeoutReached ? (
            <>
              <View
                style={[
                  styles.warningContainer,
                  isDarkMode && darkStyles.warningContainerDark,
                ]}
              >
                <View style={styles.warningHeader}>
                  <Ionicons
                    name="warning"
                    size={16}
                    color={isDarkMode ? "#FCD34D" : "#B45309"}
                  />
                  <Text
                    style={[
                      styles.warningTitle,
                      isDarkMode && darkStyles.warningTitleDark,
                    ]}
                  >
                    Slow Connection
                  </Text>
                </View>
                <Text
                  style={[
                    styles.timeoutMessage,
                    isDarkMode && darkStyles.timeoutMessageDark,
                  ]}
                >
                  Connection is taking longer than expected. Please verify your
                  network stability and try again, or continue waiting.
                </Text>
              </View>

              <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                <Text style={styles.cancelButtonText}>Abort Process</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={styles.destinationButton}
              onPress={onSetDestination}
            >
              <Ionicons
                name="flag-outline"
                size={18}
                color="white"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.destinationButtonText}>
                Set as Destination
              </Text>
            </TouchableOpacity>
          )}

          {!isTimeoutReached && (
            <TouchableOpacity style={styles.dismissRow} onPress={onClose}>
              <Text
                style={[
                  styles.dismissText,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Dismiss
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)" },
  topSheet: {
    position: "absolute",
    top: Platform.OS === "ios" ? 65 : 45,
    left: 20,
    right: 20,
    backgroundColor: "white",
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    borderRadius: 25,
    overflow: "hidden",
    paddingBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
    marginTop: 60,
  },
  imageWrapper: { width: "100%", height: 200, position: "relative" },
  coverImage: {
    width: "100%",
    height: "100%",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#F3F4F6",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  imagePlaceholderText: { fontSize: 13, color: "#999", fontWeight: "500" },
  closeButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 52 : 20,
    right: 15,
    backgroundColor: "white",
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  contentContainer: { paddingHorizontal: 20, paddingTop: 16 },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 10,
  },
  typeBadgeText: { fontSize: 12, fontWeight: "600" },
  title: { fontSize: 20, fontWeight: "700", color: "#1A1A1A", marginBottom: 5 },
  address: { fontSize: 13, color: "#777", lineHeight: 19, marginBottom: 16 },
  distanceRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9F9F9",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginBottom: 18,
  },
  distanceItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  distanceText: {
    fontSize: 12,
    color: "#333",
    fontWeight: "500",
    marginLeft: 4,
    alignItems: "center",
  },
  distanceSubLabel: {
    fontSize: 9,
    color: "#999",
    fontWeight: "400",
    marginTop: 1,
  },
  divider: { width: 1, height: 18, backgroundColor: "#E0E0E0" },
  destinationButton: {
    flexDirection: "row",
    backgroundColor: "#C44D56",
    borderRadius: 28,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#C44D56",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
    marginBottom: 12,
  },
  destinationButtonText: { color: "white", fontSize: 16, fontWeight: "700" },
  dismissRow: { alignItems: "center", paddingVertical: 2 },
  dismissText: { fontSize: 15, color: "#999", fontWeight: "500" },
  warningContainer: {
    marginTop: 4,
    backgroundColor: "#FEF3C7",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FDE68A",
    width: "100%",
    alignItems: "center",
  },
  warningHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#B45309",
    marginLeft: 6,
  },
  timeoutMessage: {
    fontSize: 13,
    color: "#92400E",
    textAlign: "center",
    lineHeight: 18,
  },
  cancelButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: "#EF4444",
    borderRadius: 8,
    width: "100%",
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 14,
  },
});

const darkStyles = StyleSheet.create({
  topSheet: { backgroundColor: "#1E293B" },
  closeButton: { backgroundColor: "#0F172A" },
  imagePlaceholder: { backgroundColor: "#334155" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  distanceRow: { backgroundColor: "#0F172A" },
  divider: { backgroundColor: "#334155" },
  warningContainerDark: {
    backgroundColor: "rgba(217, 119, 6, 0.15)",
    borderColor: "rgba(217, 119, 6, 0.3)",
  },
  warningTitleDark: { color: "#FCD34D" },
  timeoutMessageDark: { color: "#FDE68A" },
});
