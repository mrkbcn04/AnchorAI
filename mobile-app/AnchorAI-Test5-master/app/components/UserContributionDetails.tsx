import { Ionicons } from "@expo/vector-icons";
import * as ImageManipulator from "expo-image-manipulator";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  FlatList,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import {
  ContributionPhoto,
  HazardType,
  StructureType,
} from "./UserContributionGallery";

const APP_COLOR = "#DF475A";
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const AnimatedSafeAreaView = Animated.createAnimatedComponent(SafeAreaView);

export interface UserContributionDetailsProps {
  visible: boolean;
  photo: ContributionPhoto;
  photoIndex: number;
  isDatabaseItem?: boolean;
  onClose: () => void;
  onSave: (updatedPhoto: ContributionPhoto) => void;
  onDelete: () => void;
}

export default function UserContributionDetails({
  visible,
  photo,
  photoIndex,
  isDatabaseItem = false,
  onClose,
  onSave,
  onDelete,
}: UserContributionDetailsProps) {
  const defaultHazard = isDatabaseItem
    ? (photo.category as HazardType) || "Structural"
    : photo.hazardType || "Structural";

  const [selectedHazard, setSelectedHazard] =
    useState<HazardType>(defaultHazard);
  const [structureType, setStructureType] = useState<StructureType>(
    photo.structureType || "Default",
  );

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [fullscreenImageUri, setFullscreenImageUri] = useState<string | null>(
    null,
  );

  const [countdown, setCountdown] = useState(0);
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  // --- Cropper state (manual re-crop, pending photos only — database
  // items are read-only historical records and are never croppable) ---
  const [imageLayout, setImageLayout] = useState({ width: 0, height: 0 });
  const [imgNaturalSize, setImgNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [normalizedUri, setNormalizedUri] = useState<string | null>(null);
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

  // ✅ Collect all available image URIs into an array (for single or multi-photo submissions)
  const imageUris: string[] = useMemo(() => {
    if (isDatabaseItem && photo.images && photo.images.length > 0) {
      return photo.images;
    }
    if (photo.uri) return [photo.uri];
    return [];
  }, [isDatabaseItem, photo]);

  useEffect(() => {
    const calculateTimeLeft = () => {
      if (photo.cooldownUntil && !isDatabaseItem) {
        const remaining = Math.ceil((photo.cooldownUntil - Date.now()) / 1000);
        setCountdown(remaining > 0 ? remaining : 0);
      } else {
        setCountdown(0);
      }
    };
    calculateTimeLeft();
    const timerId = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timerId);
  }, [photo, visible, isDatabaseItem]);

  useEffect(() => {
    if (visible) {
      setSelectedHazard(defaultHazard);
      setStructureType(photo.structureType || "Default");
      setActiveImageIndex(0);
      setFullscreenImageUri(null);

      // Reset the cropper and re-measure the photo's natural pixel size.
      // Database items are read-only, so skip the crop baseline entirely.
      if (!isDatabaseItem) {
        setCropBoxRel({ ...DEFAULT_CROP });
        setImgNaturalSize(null);
        setNormalizedUri(null);

        const baseUri = photo.originalUri || photo.uri;
        if (baseUri) {
          ImageManipulator.manipulateAsync(baseUri, [], {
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
              setNormalizedUri(baseUri);
              setImgNaturalSize(null);
            });
        }
      }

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
      setNormalizedUri(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, photo, slideAnim, defaultHazard, isDatabaseItem]);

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

  const isCropChanged =
    !isDatabaseItem &&
    !!cropBoxRel &&
    (cropBoxRel.x !== DEFAULT_CROP.x ||
      cropBoxRel.y !== DEFAULT_CROP.y ||
      cropBoxRel.width !== DEFAULT_CROP.width ||
      cropBoxRel.height !== DEFAULT_CROP.height);

  const isChanged =
    !isDatabaseItem &&
    (selectedHazard !== photo.hazardType ||
      structureType !== (photo.structureType || "Default") ||
      isCropChanged);

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start(() => onClose());
  };

  const handleSave = async () => {
    if (isDatabaseItem) return;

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
          normalizedUri || photo.originalUri || photo.uri || "",
          [{ crop: { originX, originY, width, height } }],
          {
            compress: 1,
            format: ImageManipulator.SaveFormat.JPEG,
            base64: true,
          },
        );
        croppedUri = cropped.uri;
        croppedBase64 = cropped.base64;
      } catch (err) {
        console.error("Crop failed", err);
      } finally {
        setIsProcessingCrop(false);
      }
    }

    const isMetaChanged =
      selectedHazard !== photo.hazardType ||
      structureType !== (photo.structureType || "Default");
    const changed = isMetaChanged || isCropChanged;

    const updated = {
      ...photo,
      hazardType: selectedHazard,
      structureType:
        selectedHazard === "Structural" ? structureType : undefined,
      analysisStatus: changed ? "pending" : photo.analysisStatus,
      cooldownUntil: changed ? undefined : photo.cooldownUntil,
      ...(croppedUri ? { uri: croppedUri } : {}),
      ...(croppedBase64 ? { base64: croppedBase64 } : {}),
    };

    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start(() => onSave(updated as ContributionPhoto));
  };

  const structureOptions: StructureType[] = [
    "Post",
    "Beam",
    "Ceiling",
    "Floor",
    "Wall",
    "Default",
  ];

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
            style={[
              styles.bottomSheet,
              { transform: [{ translateY: slideAnim }] },
            ]}
          >
            {/* HEADER */}
            <View style={styles.header}>
              <TouchableOpacity onPress={handleClose} style={styles.iconButton}>
                <Ionicons name="close" size={26} color="white" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>
                {isDatabaseItem
                  ? `${photo.title || "Contribution Details"}`
                  : `Photo ${photoIndex + 1} Details`}
              </Text>
              <View style={styles.iconButton} />
            </View>

            {/* CROPPER — fixed outside the ScrollView so its pan gestures
              never compete with the ScrollView's own touch handling.
              Pending photos only; database items are read-only. */}
            {!isDatabaseItem && (
              <>
                <GestureDetector gesture={Gesture.Simultaneous()}>
                  <View
                    style={styles.cropperContainer}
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
              </>
            )}

            {/* MAIN SCROLLABLE CONTENT */}
            <ScrollView
              style={styles.content}
              showsVerticalScrollIndicator={false}
            >
              {/* CAROUSEL / IMAGE CONTAINER — database items only; pending
                photos use the cropper above instead. */}
              {isDatabaseItem && (
                <View style={styles.imageContainer}>
                  {imageUris.length > 0 ? (
                    <>
                      <FlatList
                        data={imageUris}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        keyExtractor={(_, idx) => idx.toString()}
                        onMomentumScrollEnd={(e) => {
                          const contentOffset = e.nativeEvent.contentOffset.x;
                          const viewSize =
                            e.nativeEvent.layoutMeasurement.width;
                          const index = Math.round(contentOffset / viewSize);
                          setActiveImageIndex(index);
                        }}
                        renderItem={({ item: uri }) => (
                          <TouchableOpacity
                            activeOpacity={0.9}
                            style={{ width: SCREEN_WIDTH - 40, height: 300 }}
                            onPress={() => setFullscreenImageUri(uri)}
                          >
                            <Image source={{ uri }} style={styles.largeImage} />
                            <View style={styles.enlargeBadge}>
                              <Ionicons
                                name="expand-outline"
                                size={12}
                                color="white"
                              />
                              <Text style={styles.enlargeBadgeText}>
                                Tap to enlarge
                              </Text>
                            </View>
                          </TouchableOpacity>
                        )}
                      />

                      {/* PAGINATION DOTS (if multiple photos in record) */}
                      {imageUris.length > 1 && (
                        <View style={styles.paginationDots}>
                          {imageUris.map((_, idx) => (
                            <View
                              key={idx}
                              style={[
                                styles.dot,
                                idx === activeImageIndex && styles.dotActive,
                              ]}
                            />
                          ))}
                        </View>
                      )}
                    </>
                  ) : (
                    <View
                      style={[
                        styles.largeImage,
                        { justifyContent: "center", alignItems: "center" },
                      ]}
                    >
                      <Ionicons name="image-outline" size={50} color="#666" />
                    </View>
                  )}
                </View>
              )}

              {/* HAZARD TYPE */}
              <Text style={styles.sectionTitle}>Hazard Type</Text>
              <View style={styles.hazardBarInner}>
                <TouchableOpacity
                  style={[
                    styles.hazardPill,
                    selectedHazard === "Structural" && styles.hazardPillActive,
                  ]}
                  onPress={() =>
                    !isDatabaseItem && setSelectedHazard("Structural")
                  }
                  activeOpacity={isDatabaseItem ? 1 : 0.8}
                >
                  <Ionicons
                    name="construct-outline"
                    size={18}
                    color={
                      selectedHazard === "Structural" ? "white" : "#9A9A9A"
                    }
                  />
                  <Text
                    style={[
                      styles.hazardText,
                      selectedHazard === "Structural" &&
                        styles.hazardTextActive,
                    ]}
                  >
                    Structural
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.hazardPill,
                    selectedHazard === "Fire/Electrical" &&
                      styles.hazardPillActive,
                  ]}
                  onPress={() =>
                    !isDatabaseItem && setSelectedHazard("Fire/Electrical")
                  }
                  activeOpacity={isDatabaseItem ? 1 : 0.8}
                >
                  <Ionicons
                    name="flash-outline"
                    size={18}
                    color={
                      selectedHazard === "Fire/Electrical" ? "white" : "#9A9A9A"
                    }
                  />
                  <Text
                    style={[
                      styles.hazardText,
                      selectedHazard === "Fire/Electrical" &&
                        styles.hazardTextActive,
                    ]}
                  >
                    Fire/Electrical
                  </Text>
                </TouchableOpacity>
              </View>

              {/* STRUCTURE TYPE (IF STRUCTURAL) */}
              {selectedHazard === "Structural" && (
                <>
                  <Text style={styles.sectionTitle}>Structure Type</Text>
                  <View style={styles.chipsContainer}>
                    {structureOptions.map((item) => {
                      const isActive = structureType === item;
                      return (
                        <TouchableOpacity
                          key={item}
                          style={[styles.chip, isActive && styles.chipActive]}
                          onPress={() =>
                            !isDatabaseItem && setStructureType(item)
                          }
                          activeOpacity={isDatabaseItem ? 1 : 0.7}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              isActive && styles.chipTextActive,
                            ]}
                          >
                            {item === "Default" ? "None" : item}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              {isChanged && (
                <Text style={styles.changedHint}>
                  Unsaved changes — tap &quot;Save Changes&quot; to apply.
                </Text>
              )}

              <View style={styles.spacing} />
            </ScrollView>

            {/* FOOTER */}
            <View style={styles.footer}>
              {isDatabaseItem ? (
                <View style={styles.dbBadgeContainer}>
                  <Ionicons
                    name="cloud-done-outline"
                    size={20}
                    color="#10B981"
                  />
                  <Text style={styles.dbBadgeText}>
                    Saved in Database (
                    {photo.status?.toUpperCase() || "PENDING"})
                  </Text>
                </View>
              ) : (
                <>
                  <TouchableOpacity
                    style={[
                      styles.saveButton,
                      (countdown > 0 || isProcessingCrop) &&
                        styles.saveButtonDisabled,
                    ]}
                    onPress={handleSave}
                    disabled={countdown > 0 || isProcessingCrop}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.saveButtonText}>
                      {isProcessingCrop
                        ? "Processing..."
                        : countdown > 0
                          ? `Save Changes (${countdown}s)`
                          : "Save Changes"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={onDelete}
                  >
                    <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
                    <Text style={styles.deleteButtonText}>Delete Photo</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </AnimatedSafeAreaView>

          {/* FULLSCREEN LIGHTBOX ENLARGE MODAL (database items only) */}
          <Modal
            visible={fullscreenImageUri !== null}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setFullscreenImageUri(null)}
            statusBarTranslucent={true}
          >
            <SafeAreaView style={styles.fullscreenOverlay}>
              <TouchableOpacity
                style={styles.fullscreenCloseButton}
                onPress={() => setFullscreenImageUri(null)}
              >
                <Ionicons name="close-circle" size={36} color="white" />
              </TouchableOpacity>
              {fullscreenImageUri && (
                <Image
                  source={{ uri: fullscreenImageUri }}
                  style={styles.fullscreenImage}
                  resizeMode="contain"
                />
              )}
            </SafeAreaView>
          </Modal>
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
    height: 300,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 20,
    backgroundColor: "#000",
    position: "relative",
  },
  largeImage: { width: "100%", height: "100%", resizeMode: "contain" },
  enlargeBadge: {
    position: "absolute",
    bottom: 12,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.65)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  enlargeBadgeText: { color: "white", fontSize: 11, fontWeight: "500" },
  paginationDots: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  dotActive: {
    backgroundColor: APP_COLOR,
    width: 14,
  },

  // --- CROPPER STYLES (pending photos only) ---
  cropperContainer: {
    width: "90%",
    height: 260,
    marginTop: 10,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#000",
    position: "relative",
    alignSelf: "center",
  },
  cropInstructionContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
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

  sectionTitle: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 10,
    marginTop: 10,
  },
  hazardBarInner: {
    backgroundColor: "#2A2A2A",
    flexDirection: "row",
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#333",
  },
  hazardPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
  },
  hazardPillActive: { backgroundColor: APP_COLOR },
  hazardText: {
    color: "#9A9A9A",
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 8,
  },
  hazardTextActive: { color: "white", fontWeight: "700" },
  chipsContainer: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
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
  chipText: { color: "#AAA", fontWeight: "500", fontSize: 14 },
  chipTextActive: { color: APP_COLOR, fontWeight: "bold" },
  changedHint: {
    color: APP_COLOR,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 12,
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
  dbBadgeContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    paddingVertical: 15,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  dbBadgeText: {
    color: "#10B981",
    fontSize: 15,
    fontWeight: "bold",
    marginLeft: 8,
  },

  /* FULLSCREEN LIGHTBOX STYLES */
  fullscreenOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  fullscreenCloseButton: {
    position: "absolute",
    top: Platform.OS === "android" ? 40 : 20,
    right: 20,
    zIndex: 100,
    padding: 8,
  },
  fullscreenImage: {
    width: "100%",
    height: "85%",
  },
});
