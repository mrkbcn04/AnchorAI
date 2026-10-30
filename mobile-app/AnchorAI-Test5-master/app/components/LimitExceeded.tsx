import React from "react";
import { Modal, View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const TEXT_PRIMARY = "#1F2937";
const TEXT_SECONDARY = "#6B7280";
const WARNING_YELLOW = "#F59E0B";
const WARNING_BG = "#FFFBEB";
const WARNING_BORDER = "#FDE68A";

interface LimitExceededProps {
  visible: boolean;
  onClose: () => void;
  currentTotal: number;
  attemptedQuantity: number;
  limit: number;
  action?: "add" | "restore";
}

const LimitExceeded: React.FC<LimitExceededProps> = ({
  visible,
  onClose,
  currentTotal,
  attemptedQuantity,
  limit,
  action = "add",
}) => {
  const { isDarkMode } = useTheme();
  const wouldBe = currentTotal + attemptedQuantity;
  const overflow = wouldBe - limit;

  const titleText =
    action === "restore" ? "Restore Limit Exceeded" : "Bag Limit Exceeded";
  const messageText =
    action === "restore"
      ? "Restoring these items would exceed your to-go bag's maximum capacity."
      : "Adding this item would exceed your to-go bag's maximum capacity.";
  const statLabelText =
    action === "restore" ? "Trying to restore" : "Trying to add";

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainerDark,
          ]}
        >
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.warningBoxDark,
            ]}
          >
            <Ionicons name="warning" size={64} color={WARNING_YELLOW} />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            {titleText}
          </Text>

          <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
            {messageText}
          </Text>

          <View
            style={[styles.statsCard, isDarkMode && darkStyles.warningBoxDark]}
          >
            <View style={styles.statRow}>
              <Text
                style={[styles.statLabel, isDarkMode && darkStyles.textMuted]}
              >
                Current total
              </Text>
              <Text
                style={[styles.statValue, isDarkMode && darkStyles.textLight]}
              >
                {currentTotal} / {limit}
              </Text>
            </View>
            <View
              style={[
                styles.statDivider,
                isDarkMode && darkStyles.warningDividerDark,
              ]}
            />
            <View style={styles.statRow}>
              <Text
                style={[styles.statLabel, isDarkMode && darkStyles.textMuted]}
              >
                {statLabelText}
              </Text>
              <Text style={[styles.statValue, { color: APP_COLOR }]}>
                +{attemptedQuantity}
              </Text>
            </View>
            <View
              style={[
                styles.statDivider,
                isDarkMode && darkStyles.warningDividerDark,
              ]}
            />
            <View style={styles.statRow}>
              <Text
                style={[
                  styles.statLabel,
                  { fontWeight: "700", color: TEXT_PRIMARY },
                  isDarkMode && darkStyles.textLight,
                ]}
              >
                Would become
              </Text>
              <Text
                style={[
                  styles.statValue,
                  { color: APP_COLOR, fontWeight: "800" },
                ]}
              >
                {wouldBe} / {limit}
              </Text>
            </View>
            {overflow > 0 && (
              <View
                style={[
                  styles.overflowBadge,
                  isDarkMode && darkStyles.overflowBadgeDark,
                ]}
              >
                <Text style={styles.overflowText}>
                  {overflow} item{overflow !== 1 ? "s" : ""} over the limit
                </Text>
              </View>
            )}
          </View>

          <Text style={[styles.hint, isDarkMode && darkStyles.textMuted]}>
            Please reduce the quantity or remove existing items to free up
            space.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: "85%",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  iconContainer: {
    marginBottom: 14,
    backgroundColor: WARNING_BG,
    borderRadius: 50,
    padding: 14,
    borderWidth: 1.5,
    borderColor: WARNING_BORDER,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: TEXT_PRIMARY,
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: TEXT_SECONDARY,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  hint: {
    fontSize: 12,
    color: TEXT_SECONDARY,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 20,
    fontStyle: "italic",
    paddingHorizontal: 4,
  },
  statsCard: {
    width: "100%",
    backgroundColor: WARNING_BG,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: WARNING_BORDER,
    padding: 14,
    marginBottom: 14,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  statLabel: { fontSize: 13, color: TEXT_SECONDARY, fontWeight: "500" },
  statValue: { fontSize: 14, fontWeight: "700", color: TEXT_PRIMARY },
  statDivider: {
    height: 1,
    backgroundColor: WARNING_BORDER,
    marginVertical: 4,
  },
  overflowBadge: {
    marginTop: 8,
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 10,
    alignSelf: "center",
  },
  overflowText: { fontSize: 12, color: APP_COLOR, fontWeight: "700" },
  button: {
    backgroundColor: APP_COLOR,
    paddingVertical: 13,
    paddingHorizontal: 30,
    borderRadius: 25,
    width: "100%",
    alignItems: "center",
    elevation: 2,
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  buttonText: { color: "white", fontSize: 16, fontWeight: "bold" },
});

const darkStyles = StyleSheet.create({
  modalContainerDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  warningBoxDark: { backgroundColor: "#45270A", borderColor: "#78350F" },
  warningDividerDark: { backgroundColor: "#78350F" },
  overflowBadgeDark: { backgroundColor: "#3F1D24" },
});

export default LimitExceeded;
