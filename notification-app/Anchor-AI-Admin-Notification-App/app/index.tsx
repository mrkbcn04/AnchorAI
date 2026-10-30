import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Loading from "../components/Loading";

const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";

export default function Index() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  // Auto-redirect if already logged in
  useEffect(() => {
    const checkSession = async () => {
      const data = await AsyncStorage.getItem("adminData");
      if (data) router.replace("/dashboard");
    };
    checkSession();
  }, []);

  const handleLogin = async () => {
    setErrorMessage("");

    if (!username.trim()) return setErrorMessage("Username is required.");
    if (!password) return setErrorMessage("Password is required.");

    setSigningIn(true);

    try {
      const response = await fetch(`${API_URL}/api/admin-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          userName: username.trim(),
          passWord: password.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.message || "Invalid username or password.");
      } else {
        await AsyncStorage.setItem("adminData", JSON.stringify(data.admin));
        router.replace("/dashboard");
      }
    } catch (error) {
      setErrorMessage("Unable to connect to the server.");
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.innerContainer}>
            <View style={[styles.bgShape, styles.shape1]} />
            <View style={[styles.bgShape, styles.shape2]} />

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.brandingContainer}>
                <View style={styles.logoWrapper}>
                  <Image
                    source={require("../assets/images/anchor-logo.png")}
                    style={styles.logoImage}
                    resizeMode="contain"
                  />
                </View>
                <Text style={styles.brandName}>AnchorAI</Text>
                <Text style={styles.subtitle}>Admin Notification Center</Text>
              </View>

              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.welcomeText}>Welcome back</Text>
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Username</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="person-outline"
                      size={20}
                      color="#94A3B8"
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter username"
                      placeholderTextColor="#94A3B8"
                      value={username}
                      onChangeText={(t) => {
                        setUsername(t);
                        setErrorMessage("");
                      }}
                      autoCapitalize="none"
                    />
                  </View>
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Password</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={20}
                      color="#94A3B8"
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="••••••••"
                      placeholderTextColor="#94A3B8"
                      value={password}
                      onChangeText={(t) => {
                        setPassword(t);
                        setErrorMessage("");
                      }}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity
                      style={styles.eyeIcon}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Ionicons
                        name={showPassword ? "eye-outline" : "eye-off-outline"}
                        size={20}
                        color="#94A3B8"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {errorMessage ? (
                  <Text style={styles.errorText}>{errorMessage}</Text>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.loginButton,
                    signingIn && styles.loginButtonDisabled,
                  ]}
                  activeOpacity={0.8}
                  onPress={handleLogin}
                  disabled={signingIn}
                >
                  <Text style={styles.loginButtonText}>Sign In</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
      <Loading visible={signingIn} message="Signing in..." forceLight />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#C1374A" },
  container: { flex: 1 },
  innerContainer: { flex: 1, position: "relative" },
  bgShape: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 999,
  },
  shape1: { width: 300, height: 300, top: -100, right: -100 },
  shape2: { width: 200, height: 200, top: 150, left: -80 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  brandingContainer: { alignItems: "center", marginTop: 40, marginBottom: 40 },
  logoWrapper: {
    width: 80,
    height: 80,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  logoImage: { width: 80, height: 80 },
  brandName: {
    fontSize: 32,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: "#FFFFFF",
    opacity: 0.85,
    fontWeight: "500",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 32,
    padding: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  cardHeader: { marginBottom: 32 },
  welcomeText: {
    fontSize: 26,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  inputContainer: { marginBottom: 20 },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8,
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    height: 56,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  inputIcon: { paddingLeft: 16, paddingRight: 12 },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 15,
    color: "#0F172A",
    fontWeight: "500",
  },
  eyeIcon: { padding: 16 },
  errorText: {
    color: "#EF4444",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
    marginBottom: 16,
  },
  loginButton: {
    backgroundColor: "#C1374A",
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#C1374A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  loginButtonDisabled: { opacity: 0.6 },
});
