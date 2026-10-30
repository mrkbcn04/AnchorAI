// [source: 2]
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  Dimensions,
  Image,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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

const { width, height } = Dimensions.get("window");
const APP_COLOR = "#DF475A";

// ✅ HELPER: Detects if the backend flagged this specific photo (Word-Boundary Fix)
const isPhotoRejected = (photoData: any) => {
  if (!photoData?.aiData) return false;
  const pred = (photoData.aiData.prediction || "").toLowerCase();
  const cond = (photoData.aiData.condition || "").toLowerCase();
  const piiRegex = /\b(pii|face|people|person)\b/i;

  return (
    photoData.aiData.is_flagged_pii ||
    piiRegex.test(pred) ||
    cond === "not classified" ||
    pred === "not classified"
  );
};

export default function FullAssessmentPictureRecap() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isDarkMode } = useTheme();

  const safeBack = withPreventDoubleTap(() => router.back());
  const safePush = withPreventDoubleTap((route: any) => router.push(route));

  // --- Parse Data ---
  const structureName = (params.name as string) || "Structure";
  const hazardType = (params.hazardType as string) || "Structural";
  const photos = params.results ? JSON.parse(params.results as string) : [];

  // --- PREPARE GRID DATA ---
  const gridData = [
    { type: "default", photo: photos[0], label: "DEFAULT" },
    ...photos.map((p: any, i: number) => ({
      type: "photo",
      photo: p,
      index: i + 1,
    })),
  ];

  const handlePress = (item: any) => {
    if (item.type === "default") {
      safeBack();
    } else {
      safePush({
        pathname: "/(tabs)/scanner/full-assessment-single",
        params: {
          results: params.results,
          initialIndex: item.index - 1,
          hazardType: hazardType,
          name: structureName,
        },
      });
    }
  };

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="light-content" backgroundColor={APP_COLOR} />

      <View style={styles.redHeaderContainer}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={safeBack} style={styles.headerButton}>
              <Ionicons name="chevron-back" size={28} color="white" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Captured Images</Text>
            <View style={{ width: 32 }} />
          </View>
        </SafeAreaView>
      </View>

      <View
        style={[styles.whiteSheetContainer, isDarkMode && darkStyles.container]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.infoText, isDarkMode && darkStyles.textMuted]}>
            The <Text style={{ fontWeight: "bold" }}>default picture</Text>{" "}
            opens the full result. Numbered photos open their specific details.
          </Text>

          <View style={styles.gridContainer}>
            {gridData.map((item: any, i: number) => {
              const isDefault = item.type === "default";
              const isRejected = !isDefault && isPhotoRejected(item.photo);

              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.gridItem,
                    isDefault && styles.gridItemDefault,
                    isRejected && styles.gridItemRejected,
                    isDarkMode && darkStyles.cardBg,
                    isDefault && isDarkMode && { borderColor: "#10B981" },
                    isRejected && isDarkMode && { borderColor: "#EF4444" },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => handlePress(item)}
                >
                  <Image
                    source={{ uri: item.photo?.uri }}
                    style={[styles.gridImage, isRejected && { opacity: 0.5 }]}
                  />

                  {isRejected && (
                    <View style={styles.rejectedOverlay}>
                      <Ionicons name="warning" size={24} color="#EF4444" />
                    </View>
                  )}

                  {!isDefault && !isRejected && (
                    <View style={styles.indexBadge}>
                      <Text style={styles.indexText}>{item.index}</Text>
                    </View>
                  )}

                  {isDefault && (
                    <View style={styles.defaultLabel}>
                      <Text style={styles.defaultLabelText}>DEFAULT</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={{ height: 50 }} />
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: APP_COLOR },
  redHeaderContainer: {
    height: height * 0.12,
    backgroundColor: APP_COLOR,
    paddingTop: 30,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 10,
  },
  headerTitle: { color: "white", fontSize: 20, fontWeight: "bold" },
  headerButton: { padding: 5 },
  whiteSheetContainer: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: "hidden",
  },
  scrollContent: { padding: 20, paddingTop: 25, paddingBottom: 80 },
  infoText: {
    textAlign: "center",
    color: "#6B7280",
    fontSize: 13,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "flex-start",
  },
  gridItem: {
    width: (width - 60) / 3,
    height: (width - 60) / 3,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#E5E7EB",
    elevation: 2,
    marginBottom: 2,
  },
  gridItemDefault: { borderWidth: 3, borderColor: "#10B981" },
  gridItemRejected: { borderWidth: 2, borderColor: "#EF4444" },
  gridImage: { width: "100%", height: "100%", resizeMode: "cover" },
  rejectedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  indexBadge: {
    position: "absolute",
    top: 5,
    right: 5,
    backgroundColor: APP_COLOR,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "white",
  },
  indexText: { color: "white", fontSize: 12, fontWeight: "bold" },
  defaultLabel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(16, 185, 129, 0.9)",
    paddingVertical: 4,
    alignItems: "center",
  },
  defaultLabelText: { color: "white", fontSize: 10, fontWeight: "bold" },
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
});
