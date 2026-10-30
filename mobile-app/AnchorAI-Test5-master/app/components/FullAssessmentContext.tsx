import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

const INITIAL_ROOM_TYPES = [
  "Bedroom",
  "Kitchen",
  "Living Room",
  "Garage",
  "Bathroom",
  "Dining Area",
  "Hallway",
  "Balcony",
];

const STRUCTURE_PARTS = ["Wall", "Post", "Beam", "Floor", "Ceiling"];

const DROPDOWN_ITEM_HEIGHT = 45;
const MAX_VISIBLE_FLOOR_ITEMS = 4;
const MAX_VISIBLE_ROOM_ITEMS = 5;

// ✅ HELPER: Builds a "floor-roomNumber" -> display label map. A room type
// that only appears once on a floor is shown plain ("Kitchen"). Once a
// second room of the same type shows up on that floor, every room of that
// type on that floor gets numbered ("Kitchen 1", "Kitchen 2", ...) in
// ascending room-number order — independent of the order the rooms were
// actually set up in.
const buildRoomTypeLabels = (
  lockedRooms: Record<string, string>,
): Record<string, string> => {
  const groups: Record<string, { roomNumber: number; key: string }[]> = {};
  Object.entries(lockedRooms).forEach(([key, type]) => {
    const [floor, roomNumber] = key.split("-");
    const groupKey = `${floor}|${type}`;
    if (!groups[groupKey]) groups[groupKey] = [];
    groups[groupKey].push({ roomNumber: Number(roomNumber), key });
  });

  const labels: Record<string, string> = {};
  Object.entries(groups).forEach(([groupKey, rooms]) => {
    const type = groupKey.split("|")[1];
    if (rooms.length === 1) {
      labels[rooms[0].key] = type;
    } else {
      [...rooms]
        .sort((a, b) => a.roomNumber - b.roomNumber)
        .forEach((room, idx) => {
          labels[room.key] = `${type} ${idx + 1}`;
        });
    }
  });

  return labels;
};

interface PhotoMetadata {
  floor: number;
  roomNumber: number;
  roomType: string;
  structurePart: string;
}

interface FullAssessmentContextProps {
  visible: boolean;
  onClose: () => void;
  currentContext: PhotoMetadata;
  onUpdateContext: (newContext: PhotoMetadata) => void;
  totalFloors: number;
  roomsPerFloorArray: number[];
  lockedRooms: Record<string, string>;
}

interface DropdownAnchor {
  top: number;
  left: number;
  width: number;
}

export default function FullAssessmentContext({
  visible,
  onClose,
  currentContext,
  onUpdateContext,
  totalFloors,
  roomsPerFloorArray,
  lockedRooms,
}: FullAssessmentContextProps) {
  const { isDarkMode } = useTheme();

  const [localContext, setLocalContext] = useState<PhotoMetadata>({
    ...currentContext,
  });

  const [showFloorDropdown, setShowFloorDropdown] = useState(false);
  const [showRoomDropdown, setShowRoomDropdown] = useState(false);

  // Anchors are measured relative to modalContainer, not the screen, so the
  // overlay lists line up correctly under their toggle button regardless of
  // where the bottom sheet sits on screen.
  const [floorAnchor, setFloorAnchor] = useState<DropdownAnchor | null>(null);
  const [roomAnchor, setRoomAnchor] = useState<DropdownAnchor | null>(null);

  const [isEditingCustomRoom, setIsEditingCustomRoom] = useState(false);
  const [customRoomInput, setCustomRoomInput] = useState("");
  // Snapshot of what was selected/typed right before entering edit mode, so
  // the Cancel (X) button can restore it without touching the custom name
  // the user had already confirmed.
  const [preEditSnapshot, setPreEditSnapshot] = useState({
    roomType: "",
    customInput: "",
  });
  const inputRef = useRef<TextInput>(null);

  const scrollViewRef = useRef<ScrollView>(null);
  const modalContainerRef = useRef<View>(null);
  const floorToggleRef = useRef<View>(null);
  const roomToggleRef = useRef<View>(null);

  const floors = Array.from({ length: totalFloors }, (_, i) => i + 1);
  const maxRoomsForCurrentFloor =
    roomsPerFloorArray[localContext.floor - 1] || 1;
  const rooms = Array.from(
    { length: maxRoomsForCurrentFloor },
    (_, i) => i + 1,
  );

  // Room types are only locked *within* the room that used them (handled via
  // lockedRooms + the room-number dropdown below). They are never removed
  // from the pill list just because a different room already used them —
  // a property can have more than one Bedroom, Bathroom, etc.
  const predefinedRoomTypes = INITIAL_ROOM_TYPES;

  // The modal component stays mounted while `visible` toggles, so the
  // initial useState(currentContext) above only ever fires once. Without
  // this, reopening the sheet keeps showing whatever was last edited in
  // this session — e.g. a custom room name for a room whose only photo
  // was since deleted (and is therefore unlocked again upstream). Re-sync
  // everything from the latest props each time the sheet opens.
  useEffect(() => {
    if (!visible) return;

    setLocalContext({ ...currentContext });
    setShowFloorDropdown(false);
    setShowRoomDropdown(false);
    setIsEditingCustomRoom(false);

    const key = `${currentContext.floor}-${currentContext.roomNumber}`;
    const effectiveType = lockedRooms[key] || currentContext.roomType;
    setCustomRoomInput(
      effectiveType && !INITIAL_ROOM_TYPES.includes(effectiveType)
        ? effectiveType
        : "",
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Shared by the Floor and Room dropdowns: applies a room switch and keeps
  // customRoomInput in lockstep with whichever room type that room is
  // actually locked to (or clears it for an unlocked/default room), so
  // jumping to a room locked with a custom name shows it correctly instead
  // of carrying over whatever was typed for the previously viewed room.
  const applyRoomSelection = (
    next: { floor?: number; roomNumber: number },
    lockedType?: string,
  ) => {
    setLocalContext((prev) => ({
      ...prev,
      ...next,
      roomType: lockedType || "Bedroom",
    }));
    setCustomRoomInput(
      lockedType && !INITIAL_ROOM_TYPES.includes(lockedType) ? lockedType : "",
    );
    setIsEditingCustomRoom(false);
  };

  const handleSave = () => {
    let finalRoomType = localContext.roomType;
    if (isEditingCustomRoom && customRoomInput.trim() !== "") {
      finalRoomType = customRoomInput.trim();
    }
    onUpdateContext({ ...localContext, roomType: finalRoomType });
    onClose();
  };

  const hasCustomRoomName = customRoomInput.trim() !== "";

  // True only when the custom type is the one actually applied right now —
  // NOT just "a custom name exists somewhere." Switching to a predefined
  // type (e.g. Bedroom) drops this to false even though customRoomInput
  // is still remembered.
  const isCustomSelected =
    !isEditingCustomRoom &&
    hasCustomRoomName &&
    localContext.roomType === customRoomInput.trim();

  // Once a room already has a captured photo, its room type is locked in —
  // only the assigned type stays selectable/highlighted; the rest of the
  // pills become non-interactive so the room type can't be changed out
  // from under photos that were already tagged with it.
  const currentRoomKey = `${localContext.floor}-${localContext.roomNumber}`;
  const isRoomTypeLocked = !!lockedRooms[currentRoomKey];

  // Governs the pill's solid/highlighted styling: either mid-edit, or truly selected.
  const isCustomActive = isEditingCustomRoom || isCustomSelected;

  // Same rule as the predefined chips: once a room has a locked type, only
  // that type stays interactive.
  const isCustomDisabled = isRoomTypeLocked && !isCustomActive;

  // Display-only labels (e.g. "Kitchen 1" / "Kitchen 2") for rooms whose
  // type is shared with another room on the same floor. The underlying
  // roomType value saved into context always stays the plain type name —
  // only what's shown in the dropdown text changes.
  const roomTypeLabels = useMemo(
    () => buildRoomTypeLabels(lockedRooms),
    [lockedRooms],
  );

  // Checkmark: confirm the typed custom name and select it. If nothing was
  // typed, fall back to whatever was selected before editing started.
  const confirmCustomRoom = () => {
    const trimmed = customRoomInput.trim();
    if (trimmed !== "") {
      setLocalContext({ ...localContext, roomType: trimmed });
      setCustomRoomInput(trimmed);
    } else {
      // Empty confirm = delete the saved custom name
      setCustomRoomInput("");
      if (!INITIAL_ROOM_TYPES.includes(localContext.roomType)) {
        setLocalContext({ ...localContext, roomType: "Bedroom" });
      }
    }
    setIsEditingCustomRoom(false);
  };

  // X: discard whatever was typed this round and restore the prior
  // selection — never clears a custom name that was already confirmed.
  const cancelCustomRoom = () => {
    setLocalContext({ ...localContext, roomType: preEditSnapshot.roomType });
    setCustomRoomInput(preEditSnapshot.customInput);
    setIsEditingCustomRoom(false);
  };

  // Measures the toggle button relative to modalContainer (not the raw
  // screen) so the overlay list is positioned correctly regardless of where
  // the bottom-sheet modal currently sits, then opens that dropdown.
  const openFloorDropdown = () => {
    setShowRoomDropdown(false);
    // Jump to top first (no animation, so there's no race with measureLayout)
    // — this makes the toggle's position deterministic every time.
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    if (floorToggleRef.current && modalContainerRef.current) {
      floorToggleRef.current.measureLayout(
        modalContainerRef.current as any,
        (left, top, width, height) => {
          setFloorAnchor({ top: top + height + 8, left, width });
          setShowFloorDropdown(true);
        },
        () => setShowFloorDropdown(true),
      );
    } else {
      setShowFloorDropdown(true);
    }
  };

  const openRoomDropdown = () => {
    setShowFloorDropdown(false);
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    if (roomToggleRef.current && modalContainerRef.current) {
      roomToggleRef.current.measureLayout(
        modalContainerRef.current as any,
        (left, top, width, height) => {
          setRoomAnchor({ top: top + height + 8, left, width });
          setShowRoomDropdown(true);
        },
        () => setShowRoomDropdown(true),
      );
    } else {
      setShowRoomDropdown(true);
    }
  };

  const closeDropdowns = () => {
    setShowFloorDropdown(false);
    setShowRoomDropdown(false);
  };

  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          ref={modalContainerRef}
          collapsable={false}
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainerDark,
          ]}
        >
          <View style={styles.header}>
            <Text
              style={[styles.headerTitle, isDarkMode && darkStyles.textLight]}
            >
              Set Photo Context
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons
                name="close"
                size={24}
                color={isDarkMode ? "#94A3B8" : "#666"}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.dropdownRow}>
              <View style={styles.dropdownWrapper}>
                <Text
                  style={[styles.label, isDarkMode && darkStyles.textLight]}
                >
                  Floor Level
                </Text>
                <View ref={floorToggleRef} collapsable={false}>
                  <TouchableOpacity
                    style={[
                      styles.dropdownToggle,
                      isDarkMode && darkStyles.inputBgDark,
                    ]}
                    onPress={() => {
                      if (showFloorDropdown) {
                        setShowFloorDropdown(false);
                      } else {
                        openFloorDropdown();
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownText,
                        isDarkMode && darkStyles.textLight,
                      ]}
                    >
                      Floor {localContext.floor}
                    </Text>
                    <Ionicons
                      name={showFloorDropdown ? "chevron-up" : "chevron-down"}
                      size={20}
                      color={isDarkMode ? "#94A3B8" : "#666"}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.dropdownWrapper}>
                <Text
                  style={[styles.label, isDarkMode && darkStyles.textLight]}
                >
                  Room Number
                </Text>
                <View ref={roomToggleRef} collapsable={false}>
                  <TouchableOpacity
                    style={[
                      styles.dropdownToggle,
                      isDarkMode && darkStyles.inputBgDark,
                    ]}
                    onPress={() => {
                      if (showRoomDropdown) {
                        setShowRoomDropdown(false);
                      } else {
                        openRoomDropdown();
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownText,
                        isDarkMode && darkStyles.textLight,
                      ]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      Room {localContext.roomNumber}
                      {roomTypeLabels[currentRoomKey]
                        ? ` (${roomTypeLabels[currentRoomKey]})`
                        : ""}
                    </Text>
                    <Ionicons
                      name={showRoomDropdown ? "chevron-up" : "chevron-down"}
                      size={20}
                      color={isDarkMode ? "#94A3B8" : "#666"}
                      style={{ flexShrink: 0 }}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <Text
              style={[styles.sectionTitle, isDarkMode && darkStyles.textLight]}
            >
              Room Type
            </Text>
            <View style={styles.chipContainer}>
              {predefinedRoomTypes.map((type) => {
                const isActive =
                  localContext.roomType === type && !isEditingCustomRoom;
                const isDisabled = isRoomTypeLocked && !isActive;
                return (
                  <TouchableOpacity
                    key={type}
                    disabled={isDisabled}
                    style={[
                      styles.chip,
                      isDarkMode && darkStyles.chipDark,
                      isActive && styles.chipActive,
                      isDisabled && styles.chipDisabled,
                    ]}
                    onPress={() => {
                      setLocalContext({ ...localContext, roomType: type });
                      setIsEditingCustomRoom(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isDarkMode && darkStyles.textMuted,
                        isActive && styles.chipTextActive,
                        isDisabled && styles.chipTextDisabled,
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Custom room pill sits on its own row below the predefined
                chips, styled distinctly (dashed outline → solid brand pill
                once a custom name is set) so it reads as an "add" action
                rather than another option among equals. */}
            <View style={styles.addOtherRow}>
              <View
                style={[
                  styles.customChipWrapper,
                  isDarkMode && darkStyles.customChipWrapperDark,
                  isCustomActive && styles.customChipWrapperActive,
                  isCustomDisabled && styles.chipDisabled,
                ]}
              >
                {!isEditingCustomRoom ? (
                  <View style={styles.addOtherChip}>
                    <TouchableOpacity
                      style={styles.customChipMain}
                      disabled={isCustomDisabled}
                      onPress={() => {
                        if (hasCustomRoomName) {
                          setLocalContext({
                            ...localContext,
                            roomType: customRoomInput.trim(),
                          });
                        } else {
                          setPreEditSnapshot({
                            roomType: localContext.roomType,
                            customInput: customRoomInput,
                          });
                          setIsEditingCustomRoom(true);
                          setTimeout(() => inputRef.current?.focus(), 100);
                        }
                      }}
                    >
                      {!hasCustomRoomName && (
                        <View style={styles.customChipIconCircle}>
                          <Ionicons name="add" size={14} color="white" />
                        </View>
                      )}
                      <Text
                        style={[
                          styles.customChipTextBtn,
                          isDarkMode && darkStyles.textMuted,
                          isCustomActive && styles.chipTextActive,
                          isCustomActive && styles.customChipTextActivePad,
                        ]}
                        numberOfLines={1}
                      >
                        {hasCustomRoomName
                          ? `Custom Room: ${customRoomInput.trim()}`
                          : "Add OTHER Custom Room"}
                      </Text>
                    </TouchableOpacity>

                    {/* Pencil is fully removed the moment this room is locked
        (has a captured photo) — including when the custom type is the
        one that's locked in. A locked room's type can't be changed
        or renamed from here at all, same as the predefined pills going
        fully inert; it's not enough for editing to be off only for the
        *other*, non-selected pills. */}
                    {hasCustomRoomName && !isRoomTypeLocked && (
                      <TouchableOpacity
                        style={styles.customChipEditBtn}
                        onPress={() => {
                          setPreEditSnapshot({
                            roomType: localContext.roomType,
                            customInput: customRoomInput,
                          });
                          setIsEditingCustomRoom(true);
                          setTimeout(() => inputRef.current?.focus(), 100);
                        }}
                      >
                        <Ionicons
                          name="pencil"
                          size={12}
                          color={isCustomActive ? APP_COLOR : APP_COLOR}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  <View style={styles.editingChip}>
                    <TextInput
                      ref={inputRef}
                      style={styles.customInput}
                      value={customRoomInput}
                      onChangeText={setCustomRoomInput}
                      placeholder="Type room name"
                      placeholderTextColor="#F4C7CC"
                      autoFocus
                      onSubmitEditing={confirmCustomRoom}
                      returnKeyType="done"
                    />
                    <TouchableOpacity
                      style={styles.confirmCustomBtn}
                      onPress={confirmCustomRoom}
                    >
                      <Ionicons name="checkmark" size={16} color={APP_COLOR} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              {isEditingCustomRoom && (
                <TouchableOpacity
                  style={[
                    styles.cancelCustomBtn,
                    isDarkMode && darkStyles.cancelCustomBtnDark,
                  ]}
                  onPress={cancelCustomRoom}
                >
                  <Ionicons
                    name="close"
                    size={18}
                    color={isDarkMode ? "#94A3B8" : "#666"}
                  />
                </TouchableOpacity>
              )}
            </View>

            <Text
              style={[styles.sectionTitle, isDarkMode && darkStyles.textLight]}
            >
              Structure Part
            </Text>
            <View style={styles.chipContainer}>
              {STRUCTURE_PARTS.map((part) => (
                <TouchableOpacity
                  key={part}
                  style={[
                    styles.chip,
                    isDarkMode && darkStyles.chipDark,
                    localContext.structurePart === part && styles.chipActive,
                  ]}
                  onPress={() =>
                    setLocalContext({ ...localContext, structurePart: part })
                  }
                >
                  <Text
                    style={[
                      styles.chipText,
                      isDarkMode && darkStyles.textMuted,
                      localContext.structurePart === part &&
                        styles.chipTextActive,
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {part}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>

          <View style={[styles.footer, isDarkMode && darkStyles.footerDark]}>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Save Context</Text>
            </TouchableOpacity>
          </View>

          {/* Invisible backdrop closes either open dropdown on outside tap.
              Rendered as a sibling of the ScrollView (not inside it), so it
              sits above all modal content. */}
          {(showFloorDropdown || showRoomDropdown) && (
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={closeDropdowns}
            />
          )}

          {/* Floor dropdown overlay — a sibling of the outer ScrollView, so
              its own ScrollView is never nested inside another ScrollView.
              That's what makes it reliably scrollable on both platforms. */}
          {showFloorDropdown && floorAnchor && (
            <View
              style={[
                styles.dropdownList,
                isDarkMode && darkStyles.dropdownListDark,
                {
                  top: floorAnchor.top,
                  left: floorAnchor.left,
                  width: floorAnchor.width,
                },
              ]}
            >
              <ScrollView
                style={{
                  height:
                    Math.min(floors.length, MAX_VISIBLE_FLOOR_ITEMS) *
                    DROPDOWN_ITEM_HEIGHT,
                }}
                showsVerticalScrollIndicator
                keyboardShouldPersistTaps="handled"
              >
                {floors.map((f) => (
                  <TouchableOpacity
                    key={f}
                    style={[
                      styles.dropdownItem,
                      isDarkMode && darkStyles.dropdownItemDark,
                    ]}
                    onPress={() => {
                      const newMaxRooms = roomsPerFloorArray[f - 1] || 1;
                      const newRoomNumber = Math.min(
                        localContext.roomNumber,
                        newMaxRooms,
                      );
                      const newRoomKey = `${f}-${newRoomNumber}`;
                      applyRoomSelection(
                        { floor: f, roomNumber: newRoomNumber },
                        lockedRooms[newRoomKey],
                      );
                      setShowFloorDropdown(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        isDarkMode && darkStyles.textLight,
                        localContext.floor === f &&
                          styles.dropdownItemTextActive,
                      ]}
                    >
                      Floor {f}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Room dropdown overlay — same non-nested pattern as above. */}
          {showRoomDropdown && roomAnchor && (
            <View
              style={[
                styles.dropdownList,
                isDarkMode && darkStyles.dropdownListDark,
                {
                  top: roomAnchor.top,
                  left: roomAnchor.left,
                  width: roomAnchor.width,
                },
              ]}
            >
              <ScrollView
                style={{
                  height:
                    Math.min(rooms.length, MAX_VISIBLE_ROOM_ITEMS) *
                    DROPDOWN_ITEM_HEIGHT,
                }}
                showsVerticalScrollIndicator
                keyboardShouldPersistTaps="handled"
              >
                {rooms.map((r) => {
                  const roomKey = `${localContext.floor}-${r}`;
                  const lockedType = lockedRooms[roomKey];
                  const displayLabel = roomTypeLabels[roomKey];
                  const isCurrentRoom = localContext.roomNumber === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      style={[
                        styles.dropdownItem,
                        isDarkMode && darkStyles.dropdownItemDark,
                      ]}
                      onPress={() => {
                        applyRoomSelection({ roomNumber: r }, lockedType);
                        setShowRoomDropdown(false);
                      }}
                    >
                      <View>
                        <Text
                          style={[
                            styles.dropdownItemText,
                            isDarkMode && darkStyles.textLight,
                            isCurrentRoom && styles.dropdownItemTextActive,
                          ]}
                        >
                          Room {r}
                        </Text>
                        {displayLabel && !isCurrentRoom && (
                          <Text
                            style={[
                              styles.lockedSubtext,
                              isDarkMode && darkStyles.textMuted,
                            ]}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            ({displayLabel})
                          </Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "white",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
    minHeight: "50%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#1F2937" },
  closeBtn: { padding: 4 },
  scrollContent: { padding: 20 },
  dropdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 15,
    marginBottom: 25,
  },
  dropdownWrapper: { flex: 1, position: "relative" },
  label: { fontSize: 14, fontWeight: "600", color: "#4B5563", marginBottom: 8 },
  dropdownToggle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: "#F9FAFB",
  },
  dropdownText: {
    fontSize: 15,
    color: "#1F2937",
    fontWeight: "500",
    flexShrink: 1,
    marginRight: 8,
  },
  dropdownList: {
    position: "absolute",
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    zIndex: 30,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  dropdownItemText: { fontSize: 15, color: "#4B5563" },
  dropdownItemTextActive: { color: APP_COLOR, fontWeight: "bold" },
  lockedSubtext: { fontSize: 11, color: "#9CA3AF", marginTop: 2 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 12,
  },
  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 25,
  },
  chip: {
    width: 104,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: { backgroundColor: APP_COLOR, borderColor: APP_COLOR },
  chipDisabled: { opacity: 0.35 },
  chipText: {
    color: "#4B5563",
    fontSize: 12,
    textAlign: "center",
  },
  chipTextActive: { color: "white", fontWeight: "bold" },
  chipTextDisabled: { color: "#9CA3AF" },
  customChipWrapper: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FDF1F2",
    borderRadius: 24,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: APP_COLOR,
    overflow: "hidden",
  },
  customChipWrapperActive: {
    backgroundColor: APP_COLOR,
    borderStyle: "solid",
    borderColor: APP_COLOR,
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  addOtherRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 25,
  },
  confirmCustomBtn: {
    backgroundColor: "white",
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },
  cancelCustomBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  customChipIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: APP_COLOR,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
    marginRight: 8,
  },
  customChipTextBtn: {
    fontSize: 13,
    fontWeight: "600",
    color: APP_COLOR,
    paddingVertical: 10,
    paddingRight: 14,
    marginLeft: 10,
  },
  customChipTextActivePad: { paddingLeft: 14 },
  customChipEditBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  addOtherChip: { flexDirection: "row", alignItems: "center" },
  editingChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingLeft: 14,
    paddingRight: 6,
  },
  customInput: {
    color: "white",
    fontSize: 13,
    fontWeight: "600",
    paddingVertical: 0,
    minWidth: 90,
    marginRight: 8,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    backgroundColor: "white",
  },
  saveBtn: {
    backgroundColor: APP_COLOR,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
  },
  customChipMain: { flexDirection: "row", alignItems: "center" },
  saveBtnText: { color: "white", fontSize: 16, fontWeight: "bold" },
});

const darkStyles = StyleSheet.create({
  modalContainerDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  inputBgDark: { backgroundColor: "#0F172A", borderColor: "#334155" },
  dropdownListDark: { backgroundColor: "#1E293B", borderColor: "#334155" },
  dropdownItemDark: { borderBottomColor: "#334155" },
  chipDark: { backgroundColor: "#0F172A", borderColor: "#334155" },
  customChipWrapperDark: { backgroundColor: "#0F172A", borderColor: "#334155" },
  footerDark: { backgroundColor: "#1E293B", borderTopColor: "#334155" },
  cancelCustomBtnDark: { backgroundColor: "#0F172A", borderColor: "#334155" },
});
