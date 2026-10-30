import { Ionicons } from "@expo/vector-icons";
import * as ImageManipulator from "expo-image-manipulator";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
const APP_COLOR = "#DF475A";
const { height: SCREEN_HEIGHT } = Dimensions.get("window");

const AnimatedSafeAreaView = Animated.createAnimatedComponent(SafeAreaView);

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

const DROPDOWN_ITEM_HEIGHT = 44;
const MAX_VISIBLE_FLOOR_ITEMS = 4;
const MAX_VISIBLE_ROOM_ITEMS = 5;

interface PhotoMetadata {
  floor: number;
  roomNumber: number;
  roomType: string;
  structurePart: string;
}

interface CapturedPhoto {
  uri: string;
  base64?: string;
  originalUri?: string; // NEW — the uncropped baseline, never overwritten
  originalBase64?: string; // NEW
  metadata: PhotoMetadata;
  aiData?: any;
}

interface FullAssessmentDetailsProps {
  visible: boolean;
  photo: CapturedPhoto;
  photoIndex: number;
  onClose: () => void;
  onSave: (
    updatedMetadata: PhotoMetadata,
    updatedUri?: string,
    updatedBase64?: string,
  ) => void;
  onDelete: () => void;
  totalFloors: number;
  roomsPerFloorArray: number[];
  lockedRooms: Record<string, string>;
}

interface DropdownAnchor {
  top: number;
  left: number;
  width: number;
}

// Mirrors FullAssessmentAlbum's status mapping so the badge shown here
// always matches what the gallery list shows for the same photo.
const getPhotoStatus = (aiData?: any) => {
  if (!aiData) return { type: "VALID", label: "" };
  const pred = aiData.prediction || "";

  if (pred.includes("PII Face")) return { type: "PII", label: "PII - Face" };
  if (pred.includes("PII ID"))
    return { type: "PII", label: "PII - ID & Cards" };
  if (pred.includes("PII Text")) return { type: "PII", label: "PII - Text" };

  if (pred.includes("Not Classified") || aiData.is_flagged_not_classified) {
    return { type: "UNCLASSIFIED", label: "Not Classified" };
  }

  if (aiData.is_flagged_pii || pred.includes("PII")) {
    return { type: "PII", label: "PII - Detected" };
  }

  return { type: "VALID", label: "" };
};

// ✅ HELPER: Builds a "floor-roomNumber" -> display label map. A room type
// that only appears once on a floor is shown plain ("Kitchen"). Once a
// second room of the same type shows up on that floor, every room of that
// type on that floor gets numbered ("Kitchen 1", "Kitchen 2", ...) in
// ascending room-number order.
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

export default function FullAssessmentDetails({
  visible,
  photo,
  photoIndex,
  onClose,
  onSave,
  onDelete,
  totalFloors,
  roomsPerFloorArray,
  lockedRooms,
}: FullAssessmentDetailsProps) {
  const [pendingMetadata, setPendingMetadata] = useState<PhotoMetadata>(
    photo.metadata,
  );

  // --- Dropdown state (Floor / Room) ---
  const [showFloorDropdown, setShowFloorDropdown] = useState(false);
  const [showRoomDropdown, setShowRoomDropdown] = useState(false);
  const [floorAnchor, setFloorAnchor] = useState<DropdownAnchor | null>(null);
  const [roomAnchor, setRoomAnchor] = useState<DropdownAnchor | null>(null);

  // --- Custom room-name state ---
  const [isEditingCustomRoom, setIsEditingCustomRoom] = useState(false);
  const [customRoomInput, setCustomRoomInput] = useState("");
  const [preEditSnapshot, setPreEditSnapshot] = useState({
    roomType: "",
    customInput: "",
  });
  const customInputRef = useRef<TextInput>(null);

  // Refs used to anchor the dropdown overlays to their toggle buttons.
  const sheetRef = useRef<View>(null);
  const contentContainerRef = useRef<View>(null);
  const floorToggleRef = useRef<View>(null);
  const roomToggleRef = useRef<View>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // --- Cropper state ---
  const [imageLayout, setImageLayout] = useState({ width: 0, height: 0 });
  const [imgNaturalSize, setImgNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [normalizedUri, setNormalizedUri] = useState<string | null>(null); // NEW
  const [cropBoxRel, setCropBoxRel] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const cropStartRef = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const [isProcessingCrop, setIsProcessingCrop] = useState(false);
  const MIN_CROP_FRACTION = 0.12;
  const DEFAULT_CROP = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };

  // Animation Value for sliding the sheet
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const floors = Array.from({ length: totalFloors }, (_, i) => i + 1);
  const maxRoomsForCurrentFloor =
    roomsPerFloorArray[pendingMetadata.floor - 1] || 1;
  const rooms = Array.from(
    { length: maxRoomsForCurrentFloor },
    (_, i) => i + 1,
  );

  const roomTypeLabels = useMemo(
    () => buildRoomTypeLabels(lockedRooms),
    [lockedRooms],
  );

  const currentRoomKey = `${pendingMetadata.floor}-${pendingMetadata.roomNumber}`;
  const isRoomTypeLocked = !!lockedRooms[currentRoomKey];

  useEffect(() => {
    if (visible) {
      setPendingMetadata(photo.metadata);
      setShowFloorDropdown(false);
      setShowRoomDropdown(false);
      setIsEditingCustomRoom(false);

      const effectiveType =
        lockedRooms[`${photo.metadata.floor}-${photo.metadata.roomNumber}`] ||
        photo.metadata.roomType;
      setCustomRoomInput(
        effectiveType && !INITIAL_ROOM_TYPES.includes(effectiveType)
          ? effectiveType
          : "",
      );

      // NEW: reset cropper and re-measure the photo's natural pixel size
      setCropBoxRel({ ...DEFAULT_CROP });
      setImgNaturalSize(null);
      setNormalizedUri(null);
      ImageManipulator.manipulateAsync(photo.originalUri || photo.uri, [], {
        // CHANGED
        compress: 1,
        format: ImageManipulator.SaveFormat.JPEG,
      })
        .then((normalized) => {
          setNormalizedUri(normalized.uri);
          setImgNaturalSize({
            width: normalized.width,
            height: normalized.height,
          });
        })
        .catch(() => {
          setNormalizedUri(photo.originalUri || photo.uri);
          setImgNaturalSize(null);
        });

      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 350,
        easing: Easing.out(Easing.poly(3)),
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(SCREEN_HEIGHT);
      setCropBoxRel(null);
      setImgNaturalSize(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, photo]);

  const imageDisplayMetrics = useMemo(() => {
    if (!imgNaturalSize || !imageLayout.width || !imageLayout.height) {
      return null;
    }
    const scale = Math.min(
      imageLayout.width / imgNaturalSize.width,
      imageLayout.height / imgNaturalSize.height,
    );
    const displayWidth = imgNaturalSize.width * scale;
    const displayHeight = imgNaturalSize.height * scale;
    const offsetX = (imageLayout.width - displayWidth) / 2;
    const offsetY = (imageLayout.height - displayHeight) / 2;
    return { scale, displayWidth, displayHeight, offsetX, offsetY };
  }, [imgNaturalSize, imageLayout]);

  const cropBox = useMemo(() => {
    if (!cropBoxRel || !imageDisplayMetrics) return null;
    const { offsetX, offsetY, displayWidth, displayHeight } =
      imageDisplayMetrics;
    return {
      x: offsetX + cropBoxRel.x * displayWidth,
      y: offsetY + cropBoxRel.y * displayHeight,
      width: cropBoxRel.width * displayWidth,
      height: cropBoxRel.height * displayHeight,
    };
  }, [cropBoxRel, imageDisplayMetrics]);

  const cropMoveGesture = Gesture.Pan()
    .runOnJS(true)
    .onStart(() => {
      if (cropBoxRel) cropStartRef.current = { ...cropBoxRel };
    })
    .onUpdate((event) => {
      if (!cropBoxRel || !imageDisplayMetrics) return;
      const { displayWidth, displayHeight } = imageDisplayMetrics;
      const start = cropStartRef.current;
      let newX = start.x + event.translationX / displayWidth;
      let newY = start.y + event.translationY / displayHeight;
      newX = Math.max(0, Math.min(newX, 1 - start.width));
      newY = Math.max(0, Math.min(newY, 1 - start.height));
      setCropBoxRel({
        x: newX,
        y: newY,
        width: start.width,
        height: start.height,
      });
    });

  const makeResizeGesture = (corner: "tl" | "tr" | "bl" | "br") =>
    Gesture.Pan()
      .runOnJS(true)
      .onStart(() => {
        if (cropBoxRel) cropStartRef.current = { ...cropBoxRel };
      })
      .onUpdate((event) => {
        if (!imageDisplayMetrics) return;
        const { displayWidth, displayHeight } = imageDisplayMetrics;
        const start = cropStartRef.current;
        let { x, y, width, height } = start;
        const dx = event.translationX / displayWidth;
        const dy = event.translationY / displayHeight;

        if (corner === "tl" || corner === "bl") {
          const newX = start.x + dx;
          const clampedX = Math.max(
            0,
            Math.min(newX, start.x + start.width - MIN_CROP_FRACTION),
          );
          width = start.x + start.width - clampedX;
          x = clampedX;
        }
        if (corner === "tr" || corner === "br") {
          const newWidth = start.width + dx;
          width = Math.max(MIN_CROP_FRACTION, Math.min(newWidth, 1 - start.x));
        }
        if (corner === "tl" || corner === "tr") {
          const newY = start.y + dy;
          const clampedY = Math.max(
            0,
            Math.min(newY, start.y + start.height - MIN_CROP_FRACTION),
          );
          height = start.y + start.height - clampedY;
          y = clampedY;
        }
        if (corner === "bl" || corner === "br") {
          const newHeight = start.height + dy;
          height = Math.max(
            MIN_CROP_FRACTION,
            Math.min(newHeight, 1 - start.y),
          );
        }

        setCropBoxRel({ x, y, width, height });
      });

  const resizeTLGesture = makeResizeGesture("tl");
  const resizeTRGesture = makeResizeGesture("tr");
  const resizeBLGesture = makeResizeGesture("bl");
  const resizeBRGesture = makeResizeGesture("br");

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  const hasCustomRoomName = customRoomInput.trim() !== "";
  const isCustomSelected =
    !isEditingCustomRoom &&
    hasCustomRoomName &&
    pendingMetadata.roomType === customRoomInput.trim();
  const isCustomActive = isEditingCustomRoom || isCustomSelected;
  const isCustomDisabled = isRoomTypeLocked && !isCustomActive;

  const handleSave = async () => {
    let finalRoomType = pendingMetadata.roomType;
    if (isEditingCustomRoom) {
      const trimmed = customRoomInput.trim();
      finalRoomType = trimmed !== "" ? trimmed : pendingMetadata.roomType;
    }
    const finalMetadata = { ...pendingMetadata, roomType: finalRoomType };

    let croppedUri: string | undefined;
    let croppedBase64: string | undefined;
    if (isCropChanged && cropBoxRel && imgNaturalSize) {
      try {
        setIsProcessingCrop(true);
        let originX = Math.round(cropBoxRel.x * imgNaturalSize.width);
        let originY = Math.round(cropBoxRel.y * imgNaturalSize.height);
        let width = Math.round(cropBoxRel.width * imgNaturalSize.width);
        let height = Math.round(cropBoxRel.height * imgNaturalSize.height);

        originX = Math.max(0, Math.min(originX, imgNaturalSize.width - 1));
        originY = Math.max(0, Math.min(originY, imgNaturalSize.height - 1));
        width = Math.min(width, imgNaturalSize.width - originX);
        height = Math.min(height, imgNaturalSize.height - originY);

        const cropped = await ImageManipulator.manipulateAsync(
          normalizedUri || photo.originalUri || photo.uri,
          [{ crop: { originX, originY, width, height } }],
          {
            compress: 1,
            format: ImageManipulator.SaveFormat.JPEG,
            base64: true,
          }, // add base64: true
        );
        croppedUri = cropped.uri;
        croppedBase64 = cropped.base64;
      } catch (err) {
        console.error("Crop failed", err);
      } finally {
        setIsProcessingCrop(false);
      }
    }

    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      onSave(finalMetadata, croppedUri, croppedBase64);
    });
  };

  const isCropChanged =
    cropBoxRel &&
    (cropBoxRel.x !== DEFAULT_CROP.x ||
      cropBoxRel.y !== DEFAULT_CROP.y ||
      cropBoxRel.width !== DEFAULT_CROP.width ||
      cropBoxRel.height !== DEFAULT_CROP.height);

  const isChanged =
    pendingMetadata.floor !== photo.metadata.floor ||
    pendingMetadata.roomNumber !== photo.metadata.roomNumber ||
    pendingMetadata.roomType !== photo.metadata.roomType ||
    pendingMetadata.structurePart !== photo.metadata.structurePart ||
    (isEditingCustomRoom && customRoomInput.trim() !== "") ||
    isCropChanged; // NEW

  const statusObj = getPhotoStatus(photo.aiData);
  const isPII = statusObj.type === "PII";
  const isUnclassified = statusObj.type === "UNCLASSIFIED";

  // Shared by the Floor and Room dropdowns: applies a room switch and keeps
  // customRoomInput in lockstep with whatever type that room is locked to.
  const applyRoomSelection = (
    next: { floor?: number; roomNumber: number },
    lockedType?: string,
  ) => {
    setPendingMetadata((prev) => ({
      ...prev,
      ...next,
      roomType: lockedType || "Bedroom",
    }));
    setCustomRoomInput(
      lockedType && !INITIAL_ROOM_TYPES.includes(lockedType) ? lockedType : "",
    );
    setIsEditingCustomRoom(false);
  };

  const confirmCustomRoom = () => {
    const trimmed = customRoomInput.trim();
    if (trimmed !== "") {
      setPendingMetadata((prev) => ({ ...prev, roomType: trimmed }));
      setCustomRoomInput(trimmed);
    } else {
      setCustomRoomInput("");
      if (!INITIAL_ROOM_TYPES.includes(pendingMetadata.roomType)) {
        setPendingMetadata((prev) => ({ ...prev, roomType: "Bedroom" }));
      }
    }
    setIsEditingCustomRoom(false);
  };

  const cancelCustomRoom = () => {
    setPendingMetadata((prev) => ({
      ...prev,
      roomType: preEditSnapshot.roomType,
    }));
    setCustomRoomInput(preEditSnapshot.customInput);
    setIsEditingCustomRoom(false);
  };

  const openFloorDropdown = () => {
    setShowRoomDropdown(false);
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    if (floorToggleRef.current && sheetRef.current) {
      floorToggleRef.current.measureLayout(
        sheetRef.current as any,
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
    if (roomToggleRef.current && sheetRef.current) {
      roomToggleRef.current.measureLayout(
        sheetRef.current as any,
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
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
      statusBarTranslucent={true}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={styles.overlay}>
          <AnimatedSafeAreaView
            ref={sheetRef}
            style={[
              styles.bottomSheet,
              { transform: [{ translateY: slideAnim }] },
            ]}
          >
            <View style={styles.header}>
              <TouchableOpacity onPress={handleClose} style={styles.iconButton}>
                <Ionicons name="close" size={26} color="white" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>
                Photo {photoIndex + 1} Details
              </Text>
              <View style={styles.iconButton} />
            </View>

            {/* Wraps the ScrollView + dropdown overlays so overlay position is
              measured against this fixed container, not the scrolled content. */}
            <View style={{ flex: 1 }}>
              {/* Image Preview + Cropper — FIXED, outside the ScrollView so its
                pan gestures never compete with the ScrollView's own touch
                handling. This mirrors how single-scan.tsx keeps its camera/
                crop area outside any scrollable container. */}
              <GestureDetector gesture={Gesture.Simultaneous()}>
                <View
                  style={styles.imageContainer}
                  onLayout={(e) =>
                    setImageLayout({
                      width: e.nativeEvent.layout.width,
                      height: e.nativeEvent.layout.height,
                    })
                  }
                >
                  <Image
                    source={{ uri: normalizedUri || photo.uri }}
                    style={styles.largeImage}
                    resizeMode="contain"
                  />
                  {(isPII || isUnclassified) && (
                    <View
                      style={[
                        styles.statusBadge,
                        isUnclassified && styles.statusBadgeWarning,
                      ]}
                    >
                      <Ionicons
                        name="warning"
                        size={14}
                        color={isUnclassified ? "#D97706" : "#EF4444"}
                        style={{ marginRight: 6 }}
                      />
                      <Text
                        style={[
                          styles.statusBadgeText,
                          isUnclassified && { color: "#D97706" },
                        ]}
                      >
                        {statusObj.label}
                      </Text>
                    </View>
                  )}

                  {cropBox && imageDisplayMetrics && (
                    <>
                      <View
                        pointerEvents="none"
                        style={[
                          styles.cropMask,
                          { top: 0, left: 0, right: 0, height: cropBox.y },
                        ]}
                      />
                      <View
                        pointerEvents="none"
                        style={[
                          styles.cropMask,
                          {
                            top: cropBox.y + cropBox.height,
                            left: 0,
                            right: 0,
                            bottom: 0,
                          },
                        ]}
                      />
                      <View
                        pointerEvents="none"
                        style={[
                          styles.cropMask,
                          {
                            top: cropBox.y,
                            left: 0,
                            width: cropBox.x,
                            height: cropBox.height,
                          },
                        ]}
                      />
                      <View
                        pointerEvents="none"
                        style={[
                          styles.cropMask,
                          {
                            top: cropBox.y,
                            left: cropBox.x + cropBox.width,
                            right: 0,
                            height: cropBox.height,
                          },
                        ]}
                      />

                      <GestureDetector gesture={cropMoveGesture}>
                        <View
                          style={[
                            styles.cropBoxBorder,
                            {
                              left: cropBox.x,
                              top: cropBox.y,
                              width: cropBox.width,
                              height: cropBox.height,
                            },
                          ]}
                        >
                          <View style={styles.cropGridLineVertical1} />
                          <View style={styles.cropGridLineVertical2} />
                          <View style={styles.cropGridLineHorizontal1} />
                          <View style={styles.cropGridLineHorizontal2} />
                        </View>
                      </GestureDetector>

                      <GestureDetector gesture={resizeTLGesture}>
                        <View
                          style={[
                            styles.cropHandle,
                            { left: cropBox.x - 14, top: cropBox.y - 14 },
                          ]}
                        />
                      </GestureDetector>
                      <GestureDetector gesture={resizeTRGesture}>
                        <View
                          style={[
                            styles.cropHandle,
                            {
                              left: cropBox.x + cropBox.width - 14,
                              top: cropBox.y - 14,
                            },
                          ]}
                        />
                      </GestureDetector>
                      <GestureDetector gesture={resizeBLGesture}>
                        <View
                          style={[
                            styles.cropHandle,
                            {
                              left: cropBox.x - 14,
                              top: cropBox.y + cropBox.height - 14,
                            },
                          ]}
                        />
                      </GestureDetector>
                      <GestureDetector gesture={resizeBRGesture}>
                        <View
                          style={[
                            styles.cropHandle,
                            {
                              left: cropBox.x + cropBox.width - 14,
                              top: cropBox.y + cropBox.height - 14,
                            },
                          ]}
                        />
                      </GestureDetector>
                    </>
                  )}
                </View>
              </GestureDetector>

              {/* Crop instruction label — fixed, right below the image */}
              <View style={styles.cropInstructionContainer}>
                <Ionicons
                  name="move-outline"
                  size={14}
                  color="#9A9A9A"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.cropInstructionText}>
                  Drag the cropper to crop image
                </Text>
              </View>

              <ScrollView
                ref={scrollViewRef}
                style={styles.content}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                scrollEnabled={!(showFloorDropdown || showRoomDropdown)}
              >
                {/* Floor / Room Dropdowns */}
                <View style={styles.dropdownRow}>
                  <View style={styles.dropdownWrapper}>
                    <Text style={styles.sectionTitle}>Floor Level</Text>
                    <View ref={floorToggleRef} collapsable={false}>
                      <TouchableOpacity
                        style={styles.dropdownToggle}
                        onPress={() =>
                          showFloorDropdown
                            ? setShowFloorDropdown(false)
                            : openFloorDropdown()
                        }
                      >
                        <Text style={styles.dropdownText}>
                          Floor {pendingMetadata.floor}
                        </Text>
                        <Ionicons
                          name={
                            showFloorDropdown ? "chevron-up" : "chevron-down"
                          }
                          size={18}
                          color="#9A9A9A"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.dropdownWrapper}>
                    <Text style={styles.sectionTitle}>Room Number</Text>
                    <View ref={roomToggleRef} collapsable={false}>
                      <TouchableOpacity
                        style={styles.dropdownToggle}
                        onPress={() =>
                          showRoomDropdown
                            ? setShowRoomDropdown(false)
                            : openRoomDropdown()
                        }
                      >
                        <Text
                          style={styles.dropdownText}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          Room {pendingMetadata.roomNumber}
                          {roomTypeLabels[currentRoomKey]
                            ? ` (${roomTypeLabels[currentRoomKey]})`
                            : ""}
                        </Text>
                        <Ionicons
                          name={
                            showRoomDropdown ? "chevron-up" : "chevron-down"
                          }
                          size={18}
                          color="#9A9A9A"
                          style={{ flexShrink: 0 }}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                {/* Room Type */}
                <Text style={styles.sectionTitle}>Room Type</Text>
                <View style={styles.chipsContainer}>
                  {INITIAL_ROOM_TYPES.map((type) => {
                    const isActive =
                      pendingMetadata.roomType === type && !isEditingCustomRoom;
                    const isDisabled = isRoomTypeLocked && !isActive;
                    return (
                      <TouchableOpacity
                        key={type}
                        disabled={isDisabled}
                        style={[
                          styles.chip,
                          isActive && styles.chipActive,
                          isDisabled && styles.chipDisabled,
                        ]}
                        onPress={() => {
                          setPendingMetadata((prev) => ({
                            ...prev,
                            roomType: type,
                          }));
                          setIsEditingCustomRoom(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            isActive && styles.chipTextActive,
                            isDisabled && styles.chipTextDisabled,
                          ]}
                        >
                          {type}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Custom Room Name */}
                <View style={styles.addOtherRow}>
                  <View
                    style={[
                      styles.customChipWrapper,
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
                              setPendingMetadata((prev) => ({
                                ...prev,
                                roomType: customRoomInput.trim(),
                              }));
                            } else {
                              setPreEditSnapshot({
                                roomType: pendingMetadata.roomType,
                                customInput: customRoomInput,
                              });
                              setIsEditingCustomRoom(true);
                              setTimeout(
                                () => customInputRef.current?.focus(),
                                100,
                              );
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
                              isCustomActive && styles.customChipTextActive,
                              isCustomActive && styles.customChipTextActivePad,
                            ]}
                            numberOfLines={1}
                          >
                            {hasCustomRoomName
                              ? `Custom Room: ${customRoomInput.trim()}`
                              : "Add Other Custom Room"}
                          </Text>
                        </TouchableOpacity>

                        {hasCustomRoomName && !isRoomTypeLocked && (
                          <TouchableOpacity
                            style={styles.customChipEditBtn}
                            onPress={() => {
                              setPreEditSnapshot({
                                roomType: pendingMetadata.roomType,
                                customInput: customRoomInput,
                              });
                              setIsEditingCustomRoom(true);
                              setTimeout(
                                () => customInputRef.current?.focus(),
                                100,
                              );
                            }}
                          >
                            <Ionicons
                              name="pencil"
                              size={12}
                              color={APP_COLOR}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                    ) : (
                      <View style={styles.editingChip}>
                        <TextInput
                          ref={customInputRef}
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
                          <Ionicons
                            name="checkmark"
                            size={16}
                            color={APP_COLOR}
                          />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                  {isEditingCustomRoom && (
                    <TouchableOpacity
                      style={styles.cancelCustomBtn}
                      onPress={cancelCustomRoom}
                    >
                      <Ionicons name="close" size={18} color="#9A9A9A" />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Structure Part */}
                <Text style={styles.sectionTitle}>Structure Part</Text>
                <View style={styles.chipsContainer}>
                  {STRUCTURE_PARTS.map((part) => {
                    const isActive = pendingMetadata.structurePart === part;
                    return (
                      <TouchableOpacity
                        key={part}
                        style={[styles.chip, isActive && styles.chipActive]}
                        onPress={() =>
                          setPendingMetadata((prev) => ({
                            ...prev,
                            structurePart: part,
                          }))
                        }
                      >
                        <Text
                          style={[
                            styles.chipText,
                            isActive && styles.chipTextActive,
                          ]}
                        >
                          {part}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {isChanged && (
                  <Text style={styles.changedHint}>
                    Unsaved changes — tap &quot;Save Changes&quot; to apply.
                  </Text>
                )}

                <View style={styles.spacing} />
              </ScrollView>
            </View>

            {/* Action Buttons */}
            {/* Action Buttons */}
            <View style={styles.footer}>
              <TouchableOpacity
                style={[
                  styles.saveButton,
                  !isChanged && styles.saveButtonDisabled,
                ]}
                onPress={handleSave}
                disabled={!isChanged}
                activeOpacity={0.8}
              >
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.deleteButton} onPress={onDelete}>
                <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
                <Text style={styles.deleteButtonText}>Delete Photo</Text>
              </TouchableOpacity>
            </View>

            {/* Backdrop closes either open dropdown on outside tap. Rendered
              after the footer (and outside the scroll area) so it — and the
              dropdown lists below — always paint on top of everything,
              including the footer. */}
            {(showFloorDropdown || showRoomDropdown) && (
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={closeDropdowns}
              />
            )}

            {/* Floor dropdown overlay */}
            {showFloorDropdown && floorAnchor && (
              <View
                style={[
                  styles.dropdownList,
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
                      style={styles.dropdownItem}
                      onPress={() => {
                        const newMaxRooms = roomsPerFloorArray[f - 1] || 1;
                        const newRoomNumber = Math.min(
                          pendingMetadata.roomNumber,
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
                          pendingMetadata.floor === f &&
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

            {/* Room dropdown overlay */}
            {showRoomDropdown && roomAnchor && (
              <View
                style={[
                  styles.dropdownList,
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
                    const roomKey = `${pendingMetadata.floor}-${r}`;
                    const lockedType = lockedRooms[roomKey];
                    const displayLabel = roomTypeLabels[roomKey];
                    const isCurrentRoom = pendingMetadata.roomNumber === r;
                    return (
                      <TouchableOpacity
                        key={r}
                        style={styles.dropdownItem}
                        onPress={() => {
                          applyRoomSelection({ roomNumber: r }, lockedType);
                          setShowRoomDropdown(false);
                        }}
                      >
                        <View>
                          <Text
                            style={[
                              styles.dropdownItemText,
                              isCurrentRoom && styles.dropdownItemTextActive,
                            ]}
                          >
                            Room {r}
                          </Text>
                          {displayLabel && !isCurrentRoom && (
                            <Text
                              style={styles.lockedSubtext}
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
          </AnimatedSafeAreaView>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
  },
  bottomSheet: {
    backgroundColor: "#1A1A1A",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: "88%",
    paddingTop: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 20,
    paddingBottom: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  headerTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
  iconButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  content: { padding: 20 },
  imageContainer: {
    width: "100%",
    height: 240,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 20,
    backgroundColor: "#000",
    position: "relative",
  },
  largeImage: { width: "100%", height: "100%", resizeMode: "contain" },
  statusBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.4)",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  statusBadgeWarning: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "rgba(245, 158, 11, 0.4)",
  },
  statusBadgeText: { color: "#EF4444", fontSize: 12, fontWeight: "700" },
  dropdownRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  dropdownWrapper: { flex: 1 },
  dropdownToggle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#2A2A2A",
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownText: {
    fontSize: 14,
    color: "white",
    fontWeight: "600",
    flexShrink: 1,
    marginRight: 8,
  },
  dropdownList: {
    position: "absolute",
    backgroundColor: "#2A2A2A",
    borderWidth: 1,
    borderColor: "#3A3A3A",
    borderRadius: 12,
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    zIndex: 30,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  dropdownItemText: { fontSize: 14, color: "#CCC" },
  dropdownItemTextActive: { color: APP_COLOR, fontWeight: "bold" },
  lockedSubtext: { fontSize: 11, color: "#777", marginTop: 2 },
  sectionTitle: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 10,
    marginTop: 4,
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  chip: {
    backgroundColor: "#2A2A2A",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#333",
  },
  chipActive: {
    backgroundColor: "rgba(222, 74, 91, 0.15)",
    borderColor: APP_COLOR,
  },
  chipDisabled: { opacity: 0.35 },
  chipText: { color: "#AAA", fontWeight: "500", fontSize: 13 },
  chipTextActive: { color: APP_COLOR, fontWeight: "bold" },
  chipTextDisabled: { color: "#666" },
  addOtherRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 20,
  },
  customChipWrapper: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(222, 74, 91, 0.08)",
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
  addOtherChip: { flexDirection: "row", alignItems: "center" },
  customChipMain: { flexDirection: "row", alignItems: "center" },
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

  customChipTextActive: { color: "white", fontWeight: "bold" },
  customChipEditBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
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
    backgroundColor: "#2A2A2A",
    borderWidth: 1,
    borderColor: "#333",
    alignItems: "center",
    justifyContent: "center",
  },
  changedHint: {
    color: APP_COLOR,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
  },
  spacing: { height: 40 },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#333",
    backgroundColor: "#1A1A1A",
  },
  saveButton: {
    backgroundColor: APP_COLOR,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  saveButtonDisabled: { backgroundColor: "#555", opacity: 0.8 },
  saveButtonText: { color: "white", fontSize: 16, fontWeight: "bold" },
  deleteButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    backgroundColor: "rgba(255, 107, 107, 0.1)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.3)",
  },
  deleteButtonText: {
    color: "#FF6B6B",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  cropInstructionContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 0,
    bottom: 10,
  },
  cropInstructionText: {
    color: "#9A9A9A",
    fontSize: 12,
    fontWeight: "500",
  },
  cropMask: {
    position: "absolute",
    backgroundColor: "rgba(0,0,0,0.55)",
    zIndex: 15,
  },
  cropBoxBorder: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "white",
    zIndex: 16,
  },
  cropGridLineVertical1: {
    position: "absolute",
    left: "33.33%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  cropGridLineVertical2: {
    position: "absolute",
    left: "66.66%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  cropGridLineHorizontal1: {
    position: "absolute",
    top: "33.33%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  cropGridLineHorizontal2: {
    position: "absolute",
    top: "66.66%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  cropHandle: {
    position: "absolute",
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "white",
    borderWidth: 2,
    borderColor: APP_COLOR,
    zIndex: 17,
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
  },
});
