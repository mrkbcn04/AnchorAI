import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";

import { useTheme } from "../../context/ThemeContext";

interface CommunityBarangayPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (barangay: string) => void;
  selectedBarangay?: string; // ✅ FIXED: Added missing prop
}

const BARANGAYS = [
  "Assumption",
  "Bagong Buhay I",
  "Bagong Buhay II",
  "Bagong Buhay III",
  "Citrus",
  "Cuidad Real",
  "Dulong Bayan",
  "Fatima I",
  "Fatima II",
  "Fatima III",
  "Fatima IV",
  "Fatima V",
  "Fransisco Homes - Guijo",
  "Fransisco Homes - Narra",
  "Fransisco Homes - Mulawin",
  "Fransisco Homes - Yakal",
  "Gaya-gaya",
  "Graceville",
  "Gumaok Central",
  "Gumaok East",
  "Gumaok West",
  "Kaybanban",
  "Kaypian",
  "Lawang Pari",
  "Marharlika",
  "Minuyan I",
  "Minuyan II",
  "Minuyan III",
  "Minuyan IV",
  "Minuyan V",
  "Minuyan Proper",
  "Muzon East",
  "Muzon West",
  "Muzon Proper",
  "Muzon South",
  "Paradise III",
  "Poblacion",
  "Poblacion I",
  "San Isidro",
  "San Manuel",
  "San Pedro",
  "San Martin I",
  "San Martin II",
  "San Martin III",
  "San Martin IV",
  "San Martin De Porres",
  "San Rafael I",
  "San Rafael II",
  "San Rafael III",
  "San Rafael IV",
  "San Rafael V",
  "San Roque",
  "Sapang Palay Proper",
  "Sta. Cruz I",
  "Sta. Cruz II",
  "Sta. Cruz III",
  "Sta. Cruz IV",
  "Sta. Cruz V",
  "Sto. Cristo",
  "Sto. Niño I",
  "Sto. Niño II",
  "Tungkong Mangga",
];

export default function CommunityBarangayPicker({
  visible,
  onClose,
  onSelect,
  selectedBarangay, // ✅ FIXED: Destructured new prop
}: CommunityBarangayPickerProps) {
  const { isDarkMode } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredBarangays = BARANGAYS.filter((brgy) =>
    brgy.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const slideAnim = useRef(new Animated.Value(800)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          bounciness: 0,
          speed: 14,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(800);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 800,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setSearchQuery("");
      onClose();
    });
  };

  const handleSelect = (brgy: string) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 800,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setSearchQuery("");
      onSelect(brgy);
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          slideAnim.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 100 || gestureState.vy > 1.5) {
          handleClose();
        } else {
          Animated.spring(slideAnim, {
            toValue: 0,
            bounciness: 4,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="none"
      visible={visible}
      onRequestClose={handleClose}
      statusBarTranslucent={true}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
          <TouchableWithoutFeedback>
            <Animated.View
              style={[
                styles.modalContainer,
                isDarkMode && darkStyles.modalContainer,
                { transform: [{ translateY: slideAnim }] },
              ]}
            >
              {/* DRAG HANDLE */}
              <View
                style={styles.dragHandleContainer}
                {...panResponder.panHandlers}
              >
                <View
                  style={[
                    styles.dragHandle,
                    isDarkMode && darkStyles.dragHandle,
                  ]}
                />
              </View>

              {/* HEADER */}
              <View style={styles.header}>
                <Text
                  style={[
                    styles.headerTitle,
                    isDarkMode && darkStyles.textLight,
                  ]}
                >
                  Select Barangay
                </Text>
                <TouchableOpacity
                  onPress={handleClose}
                  style={styles.closeButton}
                >
                  <Ionicons
                    name="close"
                    size={24}
                    color={isDarkMode ? "#94A3B8" : "#64748B"}
                  />
                </TouchableOpacity>
              </View>

              {/* SEARCH BAR */}
              <View
                style={[
                  styles.searchContainer,
                  isDarkMode && darkStyles.searchContainer,
                ]}
              >
                <Ionicons
                  name="search"
                  size={20}
                  color={isDarkMode ? "#94A3B8" : "#94A3B8"}
                />
                <TextInput
                  style={[
                    styles.searchInput,
                    isDarkMode && darkStyles.textLight,
                  ]}
                  placeholder="Search barangay..."
                  placeholderTextColor={isDarkMode ? "#64748B" : "#94A3B8"}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <Ionicons
                      name="close-circle"
                      size={18}
                      color={isDarkMode ? "#64748B" : "#CBD5E1"}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {/* LIST — ✅ highlights currently selected barangay */}
              <FlatList
                data={filteredBarangays}
                keyExtractor={(item) => item}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => {
                  const isSelected = item === selectedBarangay;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.itemButton,
                        isDarkMode && darkStyles.itemButton,
                        isSelected && styles.itemButtonSelected,
                      ]}
                      onPress={() => handleSelect(item)}
                    >
                      <Text
                        style={[
                          styles.itemText,
                          isDarkMode && darkStyles.textLight,
                          isSelected && styles.itemTextSelected,
                        ]}
                      >
                        {item}
                      </Text>
                      {/* ✅ Checkmark for currently selected item */}
                      {isSelected && (
                        <Ionicons name="checkmark" size={20} color="#C53646" />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Text
                      style={[
                        styles.emptyText,
                        isDarkMode && darkStyles.textMuted,
                      ]}
                    >
                      No barangay found.
                    </Text>
                  </View>
                }
              />
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: "80%",
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  dragHandleContainer: {
    paddingVertical: 16,
    alignItems: "center",
    width: "100%",
  },
  dragHandle: {
    width: 40,
    height: 4,
    backgroundColor: "#E2E8F0",
    borderRadius: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0F172A",
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: "#0F172A",
  },
  listContent: {
    paddingBottom: 20,
  },
  itemButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  itemButtonSelected: {
    backgroundColor: "#FFF0F1",
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  itemText: {
    fontSize: 16,
    color: "#334155",
    fontWeight: "500", // explicit weight so measuring and drawing match
    paddingRight: 6, // spare room so the last glyphs aren't clipped
    flexShrink: 1,
  },
  itemTextSelected: {
    color: "#C53646",
    fontWeight: "600",
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#94A3B8",
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: {
    backgroundColor: "#1E293B",
  },
  dragHandle: {
    backgroundColor: "#334155",
  },
  searchContainer: {
    backgroundColor: "#0F172A",
  },
  itemButton: {
    borderBottomColor: "#334155",
  },
  textLight: {
    color: "#F8FAFC",
  },
  textMuted: {
    color: "#94A3B8",
  },
});
