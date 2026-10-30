import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  AppState,
  Linking,
  PermissionsAndroid,
  Platform,
  SafeAreaView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "../../../context/ThemeContext";

const APP_COLOR = "#DE4A5B";

export default function PhonePermissionSettings() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const [granted, setGranted] = useState(Platform.OS === "ios"); // iOS: no runtime permission needed

  const TEXT_COLOR = isDarkMode ? "#F8FAFC" : "#333333";
  const GRAY_TEXT = isDarkMode ? "#94A3B8" : "#9CA3AF";
  const bgColor = isDarkMode ? "#0B1120" : "#FAFAFA";
  const cardColor = isDarkMode ? "#1E293B" : "#FFFFFF";

  const checkStatus = useCallback(async () => {
    if (Platform.OS !== "android") return;
    const result = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.CALL_PHONE,
    );
    setGranted(result);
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
    if (Platform.OS !== "android") return; // nothing to toggle on iOS
    if (!value) {
      Linking.openSettings();
      return;
    }
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CALL_PHONE,
    );
    const ok = result === PermissionsAndroid.RESULTS.GRANTED;
    setGranted(ok);
    if (ok) {
      await AsyncStorage.setItem("phoneCallPermissionAsked", "true");
    } else {
      Linking.openSettings();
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
          Phone Call Permission
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={[styles.card, { backgroundColor: cardColor }]}>
        <View style={styles.row}>
          <View
            style={[
              styles.iconWrapper,
              { backgroundColor: isDarkMode ? "#2A161A" : "#FFF0F1" },
            ]}
          >
            <Ionicons name="call" size={22} color="#C53646" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: TEXT_COLOR }]}>
              Call Hotlines Directly
            </Text>
            <Text style={[styles.sublabel, { color: GRAY_TEXT }]}>
              {Platform.OS === "ios"
                ? "iOS always opens the Phone app to confirm — no extra permission needed."
                : granted
                  ? "Allowed — tapping Call Now opens your dialer."
                  : "Not allowed — enable this to call hotlines from the app."}
            </Text>
          </View>
          <Switch
            value={granted}
            onValueChange={handleToggle}
            disabled={Platform.OS === "ios"}
            trackColor={{ false: "#D1D5DB", true: APP_COLOR }}
            thumbColor="#FFF"
          />
        </View>
      </View>

      {Platform.OS === "android" && (
        <Text style={[styles.note, { color: GRAY_TEXT }]}>
          If you turn this off, you'll need to re-enable it from your device's
          App Settings — Anchor AI can't request it again automatically.
        </Text>
      )}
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
