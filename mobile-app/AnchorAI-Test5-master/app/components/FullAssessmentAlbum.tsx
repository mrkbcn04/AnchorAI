import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useMemo, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { hasAskedGalleryPermission } from "@/app/utils/galleryPermission";

import { useTheme } from "../../context/ThemeContext";
import FullAssessmentDeleteNotice from "./FullAssessmentDeleteNotice";
import FullAssessmentDetails from "./FullAssessmentDetails";
import LoadingDots from "./LoadingDots";
import FileStoragePermission from "./FileStoragePermission";
import PhotoAccessAlertModal from "./PhotoAccessAlertModal";

const APP_COLOR = "#DF475A";
const MAX_GALLERY_FILE_SIZE = 5 * 1024 * 1024;

interface PhotoMetadata {
  floor: number;
  roomNumber: number;
  roomType: string;
  structurePart: string;
}

interface CapturedPhoto {
  uri: string;
  originalUri?: string;
  metadata: PhotoMetadata;
  aiData?: any;
}

interface FullAssessmentAlbumProps {
  visible: boolean;
  onClose: () => void;
  photos: CapturedPhoto[];
  onDeletePhoto?: (index: number) => void;
  maxPhotos: number;
  totalFloors: number;
  roomsPerFloorArray: number[];
  lockedRooms: Record<string, string>;
  onUploadPhotos: (photos: CapturedPhoto[]) => void;
  onUpdatePhotoMetadata: (
    index: number,
    metadata: PhotoMetadata,
    updatedUri?: string,
  ) => void;
  weeklyPhotoCount?: number;
}

const DEFAULT_METADATA: PhotoMetadata = {
  floor: 1,
  roomNumber: 1,
  roomType: "Bedroom",
  structurePart: "Wall",
};

const getPhotoStatus = (photoData: any) => {
  if (!photoData?.aiData) return { type: "VALID", label: "" };

  const pred = photoData.aiData.prediction || "";

  if (pred.includes("PII Face"))
    return { type: "PII", label: "No Hazard Detected" };
  if (pred.includes("PII ID"))
    return { type: "PII", label: "No Hazard Detected" };
  if (pred.includes("PII Text"))
    return { type: "PII", label: "No Hazard Detected" };

  if (
    pred.includes("Not Classified") ||
    photoData.aiData.is_flagged_not_classified
  ) {
    return { type: "UNCLASSIFIED", label: "No Hazard Detected" };
  }

  if (photoData.aiData.is_flagged_pii || pred.includes("PII")) {
    return { type: "PII", label: "No Hazard Detected" };
  }

  return { type: "VALID", label: "" };
};

const buildRoomTypeLabels = (
  photos: CapturedPhoto[],
): Record<string, string> => {
  const roomTypeByKey: Record<string, string> = {};
  photos.forEach((photo) => {
    const key = `${photo.metadata.floor}-${photo.metadata.roomNumber}`;
    if (!(key in roomTypeByKey)) {
      roomTypeByKey[key] = photo.metadata.roomType;
    }
  });

  const groups: Record<string, { roomNumber: number; key: string }[]> = {};
  Object.entries(roomTypeByKey).forEach(([key, type]) => {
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

export default function FullAssessmentAlbum({
  visible,
  onClose,
  photos,
  onDeletePhoto,
  maxPhotos,
  totalFloors,
  roomsPerFloorArray,
  lockedRooms,
  onUploadPhotos,
  onUpdatePhotoMetadata,
  weeklyPhotoCount = 0,
}: FullAssessmentAlbumProps) {
  const [deleteTargetIndex, setDeleteTargetIndex] = useState<number | null>(
    null,
  );
  const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);
  const { isDarkMode } = useTheme();

  const [isUploading, setIsUploading] = useState(false);
  const [uploadLabel, setUploadLabel] = useState("Preparing Photos...");
  const [showFileStoragePermission, setShowFileStoragePermission] =
    useState(false);
  const [showPermissionAlert, setShowPermissionAlert] = useState(false);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);

  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const [detailsIndex, setDetailsIndex] = useState<number | null>(null);

  const roomTypeLabels = useMemo(() => buildRoomTypeLabels(photos), [photos]);

  const MAX_WEEKLY_LIMIT = 500;
  const currentTotalWeekly = photos.length + weeklyPhotoCount;

  const remainingWeekly = Math.max(0, MAX_WEEKLY_LIMIT - currentTotalWeekly);
  const remainingAssessment = Math.max(0, maxPhotos - photos.length);
  const remainingSlots = Math.min(remainingAssessment, remainingWeekly);

  const handleDeleteRequest = (index: number) => {
    setDeleteTargetIndex(index);
  };

  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedIndices([]);
  };

  const togglePhotoSelection = (index: number) => {
    setSelectedIndices((prev) => {
      if (prev.includes(index)) {
        const next = prev.filter((i) => i !== index);
        if (next.length === 0) setIsSelectionMode(false);
        return next;
      }
      return [...prev, index];
    });
  };

  const handleLongPressPhoto = (index: number) => {
    if (!isSelectionMode) {
      setIsSelectionMode(true);
      setSelectedIndices([index]);
    }
  };

  const executeBatchDelete = () => {
    setShowBatchDeleteModal(false);
    if (onDeletePhoto) {
      [...selectedIndices]
        .sort((a, b) => b - a)
        .forEach((idx) => onDeletePhoto(idx));
    }
    setIsSelectionMode(false);
    setSelectedIndices([]);
  };

  const confirmDelete = () => {
    if (deleteTargetIndex !== null && onDeletePhoto) {
      onDeletePhoto(deleteTargetIndex);
      setDeleteTargetIndex(null);
      setDetailsIndex(null);
    }
  };

  const cancelDelete = () => {
    setDeleteTargetIndex(null);
  };

  const detailsLockedRooms = useMemo(() => {
    if (detailsIndex === null) return lockedRooms;
    const mapping: Record<string, string> = {};
    photos.forEach((p, i) => {
      if (i === detailsIndex) return;
      const key = `${p.metadata.floor}-${p.metadata.roomNumber}`;
      if (!mapping[key]) mapping[key] = p.metadata.roomType;
    });
    return mapping;
  }, [photos, detailsIndex, lockedRooms]);

  const editLockedRooms = useMemo(() => {
    if (editingIndex === null) return lockedRooms;
    const mapping: Record<string, string> = {};
    photos.forEach((p, i) => {
      if (i === editingIndex) return;
      const key = `${p.metadata.floor}-${p.metadata.roomNumber}`;
      if (!mapping[key]) mapping[key] = p.metadata.roomType;
    });
    return mapping;
  }, [photos, editingIndex, lockedRooms]);

  const handleUploadFromGallery = async () => {
    const alreadyAsked = await hasAskedGalleryPermission();
    if (!alreadyAsked) {
      setShowFileStoragePermission(true);
      return;
    }

    // No explicit permission request needed here — launchImageLibraryAsync
    // handles it internally, and on devices using the system Photo Picker
    // there's nothing to grant in the first place.
    if (remainingSlots <= 0) {
      Alert.alert(
        "Limit Reached",
        currentTotalWeekly >= MAX_WEEKLY_LIMIT
          ? `You have reached the weekly limit of ${MAX_WEEKLY_LIMIT} photos.`
          : `You can only have up to ${maxPhotos} photos in this assessment.`,
      );
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 1,
      });

      if (result.canceled || !result.assets || result.assets.length === 0)
        return;

      let assets = result.assets;
      if (assets.length > remainingSlots) {
        assets = assets.slice(0, remainingSlots);
        Alert.alert(
          "Limit Reached",
          `Only the first ${remainingSlots} photo(s) were kept to stay within limits.`,
        );
      }

      setUploadLabel("Preparing Photos...");
      setIsUploading(true);

      const prepared: CapturedPhoto[] = [];
      for (const asset of assets) {
        let fileSize = asset.fileSize;
        if (!fileSize) {
          try {
            const info = await FileSystem.getInfoAsync(asset.uri);
            fileSize = info.exists && "size" in info ? info.size : undefined;
          } catch {
            fileSize = undefined;
          }
        }
        if (fileSize && fileSize > MAX_GALLERY_FILE_SIZE) continue;

        try {
          const normalized = await ImageManipulator.manipulateAsync(
            asset.uri,
            [],
            {
              compress: 1,
              format: ImageManipulator.SaveFormat.JPEG,
            },
          );

          prepared.push({
            uri: normalized.uri,
            originalUri: normalized.uri,
            metadata: { ...DEFAULT_METADATA },
          });
        } catch {}
      }

      if (prepared.length === 0) {
        Alert.alert(
          "No Photos Added",
          "None of the selected photos could be used. Make sure each photo is 5MB or smaller.",
        );
        return;
      }

      if (prepared.length < assets.length) {
        Alert.alert(
          "Some Photos Skipped",
          `${assets.length - prepared.length} photo(s) were skipped (over 5MB or unreadable). ${prepared.length} photo(s) were added — tap them to set their Floor/Room.`,
        );
      }

      onUploadPhotos(prepared);
    } catch (error) {
      console.error("Error picking images:", error);
      Alert.alert("Error", "Could not load photos from gallery.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.container, isDarkMode && darkStyles.container]}>
        <Modal
          visible={!!fullScreenImage}
          transparent={true}
          animationType="fade"
          statusBarTranslucent
        >
          <View style={styles.fullScreenOverlay}>
            <TouchableOpacity
              style={styles.fullScreenCloseBtn}
              onPress={() => setFullScreenImage(null)}
            >
              <Ionicons name="close-circle" size={36} color="white" />
            </TouchableOpacity>
            {fullScreenImage && (
              <Image
                source={{ uri: fullScreenImage }}
                style={styles.fullScreenImage}
              />
            )}
          </View>
        </Modal>

        {detailsIndex !== null && photos[detailsIndex] && (
          <FullAssessmentDetails
            key={`${detailsIndex}-${photos[detailsIndex].uri}`}
            visible={detailsIndex !== null}
            photo={photos[detailsIndex]}
            photoIndex={detailsIndex}
            onClose={() => setDetailsIndex(null)}
            onSave={(metadata, updatedUri) => {
              onUpdatePhotoMetadata(detailsIndex, metadata, updatedUri);
              setDetailsIndex(null);
            }}
            onDelete={() => {
              handleDeleteRequest(detailsIndex);
            }}
            totalFloors={totalFloors}
            roomsPerFloorArray={roomsPerFloorArray}
            lockedRooms={detailsLockedRooms}
          />
        )}
        <LoadingDots visible={isUploading} label={uploadLabel} />

        <View style={[styles.header, isDarkMode && darkStyles.header]}>
          {isSelectionMode ? (
            <TouchableOpacity
              onPress={toggleSelectionMode}
              style={styles.backBtn}
            >
              <Text
                style={[
                  styles.headerActionText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={onClose} style={styles.backBtn}>
              <Ionicons
                name="arrow-back"
                size={24}
                color={isDarkMode ? "#F8FAFC" : "#333"}
              />
            </TouchableOpacity>
          )}
          <Text
            style={[styles.headerTitle, isDarkMode && darkStyles.textPrimary]}
          >
            {isSelectionMode
              ? `${selectedIndices.length} Selected`
              : "Assessment Gallery"}
          </Text>
          {isSelectionMode ? (
            <TouchableOpacity
              style={styles.headerRightAction}
              onPress={() => setSelectedIndices(photos.map((_, i) => i))}
            >
              <Text
                style={[
                  styles.headerActionText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.headerRightAction}
              onPress={toggleSelectionMode}
              disabled={photos.length === 0}
            >
              <Text
                style={[
                  styles.headerActionText,
                  isDarkMode && darkStyles.textPrimary,
                  photos.length === 0 && { opacity: 0.3 },
                ]}
              >
                {photos.length > 0 ? "Select" : ""}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {!isSelectionMode && (
          <View
            style={[
              styles.uploadContainer,
              isDarkMode && darkStyles.uploadContainer,
            ]}
          >
            <TouchableOpacity
              style={[
                styles.uploadButton,
                remainingSlots <= 0 && styles.uploadButtonDisabled,
              ]}
              onPress={handleUploadFromGallery}
              disabled={remainingSlots <= 0 || isUploading}
              activeOpacity={0.85}
            >
              <Ionicons name="image-outline" size={20} color="white" />
              <Text style={styles.uploadButtonText}>
                {remainingSlots <= 0
                  ? "Photo Limit Reached"
                  : "Upload from Phone"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {photos.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="images-outline"
                size={64}
                color={isDarkMode ? "#475569" : "#DDD"}
              />
              <Text
                style={[
                  styles.emptyText,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                No photos captured yet.
              </Text>
            </View>
          ) : (
            photos.map((photo, index) => {
              const statusObj = getPhotoStatus(photo);
              const isError = statusObj.type !== "VALID";
              const isPII = statusObj.type === "PII";
              const isUnclassified = statusObj.type === "UNCLASSIFIED";
              const roomKey = `${photo.metadata.floor}-${photo.metadata.roomNumber}`;
              const displayRoomType =
                roomTypeLabels[roomKey] || photo.metadata.roomType;
              const isSelected = selectedIndices.includes(index);

              return (
                <TouchableOpacity
                  key={index}
                  activeOpacity={0.85}
                  delayLongPress={400}
                  onLongPress={() => handleLongPressPhoto(index)}
                  onPress={() => {
                    if (isSelectionMode) togglePhotoSelection(index);
                  }}
                  style={[
                    styles.photoCard,
                    isDarkMode && darkStyles.photoCard,
                    isError && styles.photoCardRejected,
                    isError && isDarkMode && darkStyles.photoCardRejectedDark,
                    isUnclassified && { borderColor: "#F59E0B" },
                    isUnclassified &&
                      isDarkMode && {
                        borderColor: "#D97706",
                        backgroundColor: "#451A03",
                      },
                    isSelected && { borderColor: APP_COLOR, borderWidth: 2 },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.thumbnailWrapper}
                    activeOpacity={0.8}
                    onPress={() => {
                      if (isSelectionMode) {
                        togglePhotoSelection(index);
                      } else {
                        setFullScreenImage(photo.uri);
                      }
                    }}
                  >
                    <Image
                      source={{ uri: photo.uri }}
                      style={[
                        styles.photoThumbnail,
                        isError && { opacity: 0.6 },
                      ]}
                    />
                    {isError && !isSelectionMode && (
                      <View style={styles.rejectedOverlay}>
                        <Ionicons
                          name="warning"
                          size={20}
                          color={isPII ? "#EF4444" : "#F59E0B"}
                        />
                      </View>
                    )}
                    {isSelectionMode && (
                      <View
                        style={[
                          styles.checkbox,
                          isSelected && styles.checkboxSelected,
                        ]}
                      >
                        {isSelected && (
                          <Ionicons name="checkmark" size={12} color="white" />
                        )}
                      </View>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.photoDetails}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (isSelectionMode) {
                        togglePhotoSelection(index);
                      } else {
                        setDetailsIndex(index);
                      }
                    }}
                  >
                    <View style={styles.tagRow}>
                      <View style={[styles.tag, isDarkMode && darkStyles.tag]}>
                        <Text style={styles.tagText}>
                          Floor {photo.metadata.floor}
                        </Text>
                      </View>
                      <View style={[styles.tag, isDarkMode && darkStyles.tag]}>
                        <Text style={styles.tagText}>{displayRoomType}</Text>
                      </View>

                      {isPII && (
                        <View style={styles.errorTag}>
                          <Text style={styles.errorTagText}>
                            {statusObj.label}
                          </Text>
                        </View>
                      )}
                      {isUnclassified && (
                        <View
                          style={[
                            styles.errorTag,
                            { backgroundColor: "#FEF3C7" },
                          ]}
                        >
                          <Text
                            style={[styles.errorTagText, { color: "#D97706" }]}
                          >
                            {statusObj.label}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.photoInfoRow}>
                      <Text
                        style={[
                          styles.photoInfo,
                          isDarkMode && darkStyles.textPrimary,
                        ]}
                      >
                        {photo.metadata.structurePart}
                      </Text>
                      <Ionicons
                        name="chevron-forward"
                        size={14}
                        color={isDarkMode ? "#94A3B8" : "#9CA3AF"}
                        style={{ marginLeft: 6 }}
                      />
                    </View>
                  </TouchableOpacity>

                  {!isSelectionMode && (
                    <TouchableOpacity
                      onPress={() => handleDeleteRequest(index)}
                      style={styles.deleteBtn}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color="#EF4444"
                      />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
        {isSelectionMode && selectedIndices.length > 0 && (
          <View style={styles.floatingDeleteBar}>
            <TouchableOpacity
              style={styles.batchDeleteButton}
              onPress={() => setShowBatchDeleteModal(true)}
            >
              <Ionicons name="trash-outline" size={20} color="white" />
              <Text style={styles.batchDeleteText}>
                Delete Selected ({selectedIndices.length})
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FileStoragePermission
        visible={showFileStoragePermission}
        onAllow={() => {
          setShowFileStoragePermission(false);

          // Wait for the custom modal's unmount animation to finish
          // before proceeding.
          setTimeout(async () => {
            // No explicit permission request needed here — launchImageLibraryAsync
            // (inside handleUploadFromGallery) handles it internally, and on devices
            // using the system Photo Picker there's nothing to grant in the first place.
            await AsyncStorage.setItem("fileStoragePermissionAsked", "true");
            await handleUploadFromGallery();
          }, 500);
        }}
        onDeny={async () => {
          setShowFileStoragePermission(false);
          await AsyncStorage.removeItem("fileStoragePermissionAsked");
        }}
      />

      <PhotoAccessAlertModal
        visible={showPermissionAlert}
        onClose={() => setShowPermissionAlert(false)}
      />

      <FullAssessmentDeleteNotice
        visible={deleteTargetIndex !== null}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
      />
      <FullAssessmentDeleteNotice
        visible={showBatchDeleteModal}
        onClose={() => setShowBatchDeleteModal(false)}
        onConfirm={executeBatchDelete}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 15,
    backgroundColor: "#FFF",
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#333" },
  backBtn: { padding: 5 },
  uploadContainer: {
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  uploadButton: {
    flexDirection: "row",
    backgroundColor: APP_COLOR,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  uploadButtonDisabled: { backgroundColor: "#CBD5E1" },
  uploadButtonText: { color: "white", fontSize: 15, fontWeight: "700" },
  scrollContent: { padding: 20, paddingBottom: 100 },
  photoCard: {
    flexDirection: "row",
    backgroundColor: "#FFF",
    borderRadius: 16,
    marginBottom: 16,
    padding: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  photoCardRejected: {
    borderColor: "#EF4444",
    borderWidth: 2,
    backgroundColor: "#FEF2F2",
  },
  thumbnailWrapper: {
    position: "relative",
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: "hidden",
  },
  photoThumbnail: {
    width: "100%",
    height: "100%",
    backgroundColor: "#F3F4F6",
  },
  rejectedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  photoDetails: { flex: 1, marginLeft: 15 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 6 },
  tag: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: { fontSize: 10, color: "#666" },
  errorTag: {
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  errorTagText: { fontSize: 10, color: "#EF4444", fontWeight: "bold" },
  photoInfoRow: { flexDirection: "row", alignItems: "center" },
  photoInfo: { fontSize: 14, fontWeight: "bold", color: "#333" },
  deleteBtn: { padding: 10 },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 100,
  },
  emptyText: { color: "#888", marginTop: 10, fontSize: 16 },
  fullScreenOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  fullScreenCloseBtn: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  fullScreenImage: {
    width: "100%",
    height: "85%",
    resizeMode: "contain",
  },
  headerActionText: { fontSize: 16, fontWeight: "600", color: APP_COLOR },
  headerRightAction: { padding: 5, minWidth: 60, alignItems: "flex-end" },
  checkbox: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#FFF",
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxSelected: { backgroundColor: APP_COLOR, borderColor: APP_COLOR },
  floatingDeleteBar: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: "rgba(30, 30, 30, 0.95)",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  batchDeleteButton: {
    flexDirection: "row",
    backgroundColor: "#EF4444",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  batchDeleteText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
});

const darkStyles = StyleSheet.create({
  container: { backgroundColor: "#0B1120" },
  header: { backgroundColor: "#1E293B" },
  uploadContainer: { backgroundColor: "#1E293B", borderBottomColor: "#334155" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  photoCard: { backgroundColor: "#1E293B", borderColor: "#334155" },
  photoCardRejectedDark: {
    backgroundColor: "#3B1219",
    borderColor: "#EF4444",
  },
  tag: { backgroundColor: "#334155" },
});
