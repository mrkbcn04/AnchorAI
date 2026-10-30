import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  Image,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Loading from "../../components/Loading";
import LogoutNotice from "../../components/LogoutNotice";
import { useTheme } from "../../context/ThemeContext";

const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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"; // ✅ Added authorization token[cite: 10]

export default function Profile() {
  const router = useRouter();
  const { isDarkMode, toggleTheme } = useTheme();
  const [logoutNoticeVisible, setLogoutNoticeVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [adminData, setAdminData] = useState<any>(null);

  useEffect(() => {
    const loadProfile = async () => {
      const storedAdmin = await AsyncStorage.getItem("adminData");
      if (storedAdmin) setAdminData(JSON.parse(storedAdmin));
    };
    loadProfile();
  }, []);

  const handleLogoutPress = () => setLogoutNoticeVisible(true);

  const handleLogoutConfirm = async () => {
    setLogoutNoticeVisible(false);
    setLoggingOut(true);

    if (adminData) {
      // ✅ Included Bearer token in headers[cite: 9, 10]
      await fetch(`${API_URL}/api/admin/push-token`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ userName: adminData.userName }),
      }).catch((err) =>
        console.error("Logout push token clearance failed:", err),
      );
    }

    await AsyncStorage.removeItem("adminData");
    setLoggingOut(false);
    router.replace("/");
  };

  return (
    <SafeAreaView style={[styles.safeArea, isDarkMode && darkStyles.safeArea]}>
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={isDarkMode ? "#F8FAFC" : "#0F172A"}
            />
          </TouchableOpacity>
          <Text
            style={[styles.headerTitle, isDarkMode && darkStyles.textLight]}
          >
            Profile
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Image
              source={{
                uri: "https://ui-avatars.com/api/?name=Admin&background=C1374A&color=fff&size=150",
              }}
              style={styles.avatarImage}
            />
          </View>

          <Text style={[styles.adminName, isDarkMode && darkStyles.textLight]}>
            {adminData?.firstName
              ? `${adminData.firstName} ${adminData.lastName}`
              : "Administrator"}
          </Text>
          <Text style={[styles.username, isDarkMode && darkStyles.textMuted]}>
            @{adminData?.userName || "admin"} •{" "}
            {adminData?.position || "System"}
          </Text>
        </View>

        <View
          style={[
            styles.settingsSection,
            isDarkMode && darkStyles.cardBackground,
          ]}
        >
          <Text style={styles.sectionTitle}>Theme</Text>
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View
                style={[
                  styles.settingIconContainer,
                  { backgroundColor: isDarkMode ? "#334155" : "#1E293B" },
                ]}
              >
                <Ionicons name="moon" size={18} color="#FFFFFF" />
              </View>
              <Text
                style={[styles.settingText, isDarkMode && darkStyles.textLight]}
              >
                Dark Mode
              </Text>
            </View>
            <Switch
              trackColor={{ false: "#E2E8F0", true: "#334155" }}
              thumbColor={isDarkMode ? "#FFFFFF" : "#F8FAFC"}
              ios_backgroundColor="#E2E8F0"
              onValueChange={toggleTheme}
              value={isDarkMode}
            />
          </View>
        </View>
        <View style={styles.spacer} />

        <TouchableOpacity
          style={[
            styles.logoutButton,
            isDarkMode && darkStyles.logoutButtonDark,
          ]}
          onPress={handleLogoutPress}
        >
          <Ionicons
            name="log-out-outline"
            size={20}
            color="#EF4444"
            style={styles.logoutIcon}
          />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>
      <LogoutNotice
        visible={logoutNoticeVisible}
        onConfirm={handleLogoutConfirm}
        onCancel={() => setLogoutNoticeVisible(false)}
      />
      <Loading visible={loggingOut} message="Logging out..." />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  container: { flex: 1, paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Platform.OS === "android" ? 40 : 10,
    marginBottom: 32,
  },
  backButton: { padding: 8, marginLeft: -8 },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#0F172A" },
  profileSection: { alignItems: "center", marginBottom: 40 },
  avatarContainer: {
    position: "relative",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  badge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#C1374A",
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  adminName: {
    fontSize: 24,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4,
  },
  username: { fontSize: 15, color: "#64748B", fontWeight: "500" },
  settingsSection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  settingLeft: { flexDirection: "row", alignItems: "center" },
  settingIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  settingText: { fontSize: 16, fontWeight: "600", color: "#1E293B" },
  spacer: { flex: 1 },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEF2F2",
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FEE2E2",
    marginBottom: Platform.OS === "ios" ? 10 : 30,
    bottom: 20,
  },
  logoutIcon: { marginRight: 8 },
  logoutText: { color: "#EF4444", fontSize: 16, fontWeight: "700" },
});

const darkStyles = StyleSheet.create({
  safeArea: { backgroundColor: "#0F172A" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  cardBackground: { backgroundColor: "#1E293B", borderColor: "#334155" },
  logoutButtonDark: { backgroundColor: "#450a0a", borderColor: "#7f1d1d" },
});
