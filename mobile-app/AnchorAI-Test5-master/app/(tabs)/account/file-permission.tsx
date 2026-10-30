import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  AppState,
  Linking,
  Platform,
  SafeAreaView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";

import { useTheme } from "../../../context/ThemeContext";

const APP_COLOR = "#DE4A5B";

export default function FilePermissionSettings() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const [status, setStatus] = useState<"granted" | "denied" | "undetermined">(
    "undetermined",
  );

  const TEXT_COLOR = isDarkMode ? "#F8FAFC" : "#333333";
  const GRAY_TEXT = isDarkMode ? "#94A3B8" : "#9CA3AF";
  const bgColor = isDarkMode ? "#0B1120" : "#FAFAFA";
  const cardColor = isDarkMode ? "#1E293B" : "#FFFFFF";

  const checkStatus = useCallback(async () => {
    const { status: current } =
      await ImagePicker.getMediaLibraryPermissionsAsync();
    setStatus(current as any);
  }, []);

  useFocusEffect(
    useCallback(() => {
      checkStatus();
      const sub = AppState.addEventListener("change", (next) => {
        if (next === "active") checkStatus();
      });
      return () => sub.remove();
    }, [checkStatus]),
  );

  const handleToggle = async (value: boolean) => {
    if (!value) {
      // Can't be revoked programmatically — send them to Settings
      Linking.openSettings();
      return;
    }
    const { status: result } =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    setStatus(result as any);
    if (result !== "granted") {
      Linking.openSettings();
    } else {
      await AsyncStorage.setItem("fileStoragePermissionAsked", "true");
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bgColor }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons
            name="arrow-back"
            size={24}
            color={isDarkMode ? "#F8FAFC" : "#333"}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: TEXT_COLOR }]}>
          File Storage Permission
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={[styles.card, { backgroundColor: cardColor }]}>
        <View style={styles.row}>
          <View
            style={[
              styles.iconWrapper,
              { backgroundColor: isDarkMode ? "#3B1219" : "#FCECEC" },
            ]}
          >
            <Ionicons name="images" size={22} color={APP_COLOR} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: TEXT_COLOR }]}>
              Photo & File Access
            </Text>
            <Text style={[styles.sublabel, { color: GRAY_TEXT }]}>
              {status === "granted"
                ? "Allowed — you can upload photos from your gallery."
                : "Not allowed — uploads from gallery are disabled."}
            </Text>
          </View>
          <Switch
            value={status === "granted"}
            onValueChange={handleToggle}
            trackColor={{ false: "#D1D5DB", true: APP_COLOR }}
            thumbColor="#FFF"
          />
        </View>
      </View>

      <Text style={[styles.note, { color: GRAY_TEXT }]}>
        {Platform.OS === "ios"
          ? "If you turn this off, you'll need to re-enable it from the iOS Settings app — Anchor AI can't request it again automatically."
          : "If you turn this off, you'll need to re-enable it from your device's App Settings — Anchor AI can't request it again automatically."}
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 45 : 20,
    paddingBottom: 15,
  },
  backBtn: { padding: 4, marginLeft: -4 },
  headerTitle: { fontSize: 18, fontWeight: "bold" },
  card: {
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  label: { fontSize: 15, fontWeight: "700" },
  sublabel: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  note: {
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 20,
    marginTop: 16,
  },
});
