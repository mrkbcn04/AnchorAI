import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#FEF2F2";
const ICON_COLOR = "#EF4444";

interface MaxBagItemsProps {
  visible: boolean;
  onClose: () => void;
  limit: number;
}

export default function MaxBagItems({
  visible,
  onClose,
  limit,
}: MaxBagItemsProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent={true}
      animationType="none"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[styles.card, isDarkMode && darkStyles.cardDark, { opacity }]}
        >
          <View style={styles.contentWrapper}>
            <View
              style={[
                styles.iconWrapper,
                isDarkMode && darkStyles.iconWrapperDark,
              ]}
            >
              <Feather name="alert-circle" size={32} color={ICON_COLOR} />
            </View>

            <View style={styles.textContainer}>
              <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
                Bag is Full
              </Text>
              <Text
                style={[styles.message, isDarkMode && darkStyles.textMuted]}
              >
                You have reached the limit of{" "}
                <Text
                  style={[
                    { fontWeight: "bold" },
                    isDarkMode && darkStyles.textLight,
                  ]}
                >
                  {limit} items
                </Text>
                .{"\n"}You cannot add more items.
              </Text>
            </View>

            <TouchableOpacity onPress={onClose} style={styles.button}>
              <Text style={styles.buttonText}>Okay, I understand</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    width: "85%",
    maxWidth: 360,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 20,
  },
  contentWrapper: { alignItems: "center", gap: 20 },
  iconWrapper: {
    width: 60,
    height: 60,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  textContainer: { alignItems: "center", gap: 8 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1F2937" },
  message: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 22,
  },
  button: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  buttonText: { color: "white", fontWeight: "600", fontSize: 16 },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconWrapperDark: { backgroundColor: "#3F1D24" },
});
