import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useState, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
  DeviceEventEmitter,
  FlatList,
  Image,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Animated,
} from "react-native";
import LoadingDots from "./LoadingDots";
import UserContributionDeletePhoto from "./UserContributionDeletePhoto";
import UserContributionDetails from "./UserContributionDetails";
import UserContributionAnalyzeInvalidModal from "./UserContributionFail";
import FileStoragePermission from "./FileStoragePermission";
import PhotoAccessAlertModal from "./PhotoAccessAlertModal";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { hasAskedGalleryPermission } from "@/app/utils/galleryPermission";

const API_URL = `${process.env.EXPO_PUBLIC_MB}/api`;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

const APP_COLOR = "#DF475A";
const MAX_PHOTOS = 20;

export type HazardType = "Structural" | "Fire/Electrical";
export type StructureType =
  | "Post"
  | "Beam"
  | "Ceiling"
  | "Floor"
  | "Wall"
  | "Default";

export interface ContributionPhoto {
  _id?: string;
  uri?: string;
  base64?: string | null;
  originalUri?: string;
  originalBase64?: string | null;
  images?: string[];
  title?: string;
  hazardType?: HazardType;
  category?: string;
  structureType?: StructureType;
  analysisStatus?: "pending" | "valid" | "invalid";
  rejectionReason?: string;
  status?: string;
  cooldownUntil?: number;
}

export interface UserContributionGalleryProps {
  visible: boolean;
  photos: ContributionPhoto[];
  accountId?: string | null;
  dbWeeklyCount?: number;
  onClose: () => void;
}

const isNotClassified = (value?: string) => {
  const normalized = (value || "").trim().toLowerCase();
  return (
    normalized.startsWith("not classified-") ||
    normalized.startsWith("not classified_") ||
    normalized === "not classified"
  );
};

const classifyReason = (predRaw?: string): string => {
  const pred = (predRaw || "").toLowerCase();
  if (
    pred.includes("face") ||
    pred.includes("people") ||
    pred.includes("person")
  )
    return "PII - Face / People";
  if (pred.includes("text") || pred.includes("document"))
    return "PII - Text / Documents";
  if (pred.includes("plate") || pred.includes("license"))
    return "PII - Plate Number";
  if (pred.includes("pii")) return "PII Detected";
  return "Undefined";
};

const getRejectionReason = (aiData: any): string | null => {
  if (aiData?.detailed_photo_analysis) {
    for (const photo of aiData.detailed_photo_analysis) {
      if (
        isNotClassified(photo.prediction) ||
        isNotClassified(photo.condition)
      ) {
        return classifyReason(photo.prediction);
      }
    }
  }

  if (isNotClassified(aiData?.overall_status)) {
    return "Undefined";
  }

  return null;
};

const requestAnalysis = async (
  photo: ContributionPhoto,
  signal?: AbortSignal,
): Promise<string | null> => {
  if (!photo.base64) throw new Error("No Base64 data available");

  const spaceUrl =
    photo.hazardType === "Structural"
      ? process.env.EXPO_PUBLIC_UCS || ""
      : process.env.EXPO_PUBLIC_UCE || "";

  const aiRes = await fetch(spaceUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${HF_API_TOKEN}`,
    },
    body: JSON.stringify({ photos: [{ image_base64: photo.base64 }] }),
    signal,
  });

  if (!aiRes.ok) throw new Error("AI_ERROR");
  return getRejectionReason(await aiRes.json());
};

const SkeletonRow = () => {
  const fadeAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [fadeAnim]);

  return (
    <Animated.View style={[styles.photoRow, { opacity: fadeAnim }]}>
      <View style={styles.photoInfoContainer}>
        <View style={[styles.previewImage, { backgroundColor: "#333" }]} />
        <View style={styles.photoTextContainer}>
          <View
            style={{
              height: 16,
              backgroundColor: "#333",
              borderRadius: 4,
              width: "60%",
              marginBottom: 8,
            }}
          />
          <View
            style={{
              height: 12,
              backgroundColor: "#333",
              borderRadius: 4,
              width: "40%",
            }}
          />
        </View>
      </View>
    </Animated.View>
  );
};

export default function UserContributionGallery({
  visible,
  photos: initialPhotos,
  accountId,
  dbWeeklyCount = 0,
  onClose,
}: UserContributionGalleryProps) {
  const [photos, setPhotos] = useState<ContributionPhoto[]>(initialPhotos);

  const [activeTab, setActiveTab] = useState<"pending" | "database">("pending");
  const [dbPhotos, setDbPhotos] = useState<ContributionPhoto[]>([]);
  const [isLoadingDb, setIsLoadingDb] = useState(false);
  const [showFileStoragePermission, setShowFileStoragePermission] =
    useState(false);
  const [showPermissionAlert, setShowPermissionAlert] = useState(false);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);

  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(
    null,
  );
  const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);
  const [analyzingIndex, setAnalyzingIndex] = useState<number | null>(null);
  const [globalLoadingText, setGlobalLoadingText] = useState<string | null>(
    null,
  );
  const [isBatchAnalyzing, setIsBatchAnalyzing] = useState(false);
  const batchRunRef = useRef<{
    cancelled: boolean;
    controller: AbortController | null;
  } | null>(null);

  const [showInvalidModal, setShowInvalidModal] = useState(false);

  const [showBatchSummary, setShowBatchSummary] = useState(false);
  const [batchSummary, setBatchSummary] = useState({ ok: 0, failed: 0 });
  const [invalidReason, setInvalidReason] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    setPhotos(initialPhotos);
    setIsSelectionMode(false);
    setSelectedIndices([]);
  }, [initialPhotos, visible]);

  const fetchDatabasePhotos = async () => {
    if (!accountId) return;
    setIsLoadingDb(true);
    try {
      const res = await fetch(
        `${API_URL}/contributions?accountId=${accountId}`,
        {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        },
      );
      const data = await res.json();
      if (data.success) {
        setDbPhotos(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch past contributions:", error);
    } finally {
      setIsLoadingDb(false);
    }
  };

  useEffect(() => {
    if (visible && activeTab === "database") {
      fetchDatabasePhotos();
    }
    setIsSelectionMode(false);
    setSelectedIndices([]);
  }, [visible, activeTab, accountId]);

  const syncPhotos = (updatedPhotos: ContributionPhoto[]) => {
    setPhotos(updatedPhotos);
    DeviceEventEmitter.emit("UPDATE_CONTRIBUTION_PHOTOS", updatedPhotos);
  };

  const handleUploadFromGallery = async () => {
    const alreadyAsked = await hasAskedGalleryPermission();
    if (!alreadyAsked) {
      setShowFileStoragePermission(true);
      return;
    }

    // No explicit permission request needed here — launchImageLibraryAsync
    // handles it internally, and on devices using the system Photo Picker
    // there's nothing to grant in the first place.
    const currentTotal = photos.length + dbWeeklyCount;

    if (currentTotal >= MAX_PHOTOS) {
      Alert.alert(
        "Limit Reached",
        `You have reached the weekly limit of ${MAX_PHOTOS} photos.`,
      );
      return;
    }
    const remainingSlots = MAX_PHOTOS - currentTotal;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets) {
        setGlobalLoadingText("Preparing Photos...");
        setTimeout(() => {
          const newPhotos: ContributionPhoto[] = result.assets.map((asset) => ({
            uri: asset.uri,
            base64: asset.base64 ?? undefined,
            originalUri: asset.uri,
            originalBase64: asset.base64 ?? undefined,
            hazardType: "Structural",
            structureType: "Default",
            analysisStatus: "pending",
          }));
          const combinedPhotos = [...photos, ...newPhotos].slice(0, MAX_PHOTOS);
          syncPhotos(combinedPhotos);
          setGlobalLoadingText(null);
        }, 800);
      }
    } catch (error) {
      Alert.alert("Error", "Could not load photos from gallery.");
    }
  };

  const handleUpdatePhoto = (
    indexToUpdate: number,
    updatedPhoto: ContributionPhoto,
  ) => {
    if (activeTab === "pending") {
      const updatedPhotos = [...photos];
      updatedPhotos[indexToUpdate] = updatedPhoto;
      syncPhotos(updatedPhotos);
    }
    setSelectedPhotoIndex(null);
  };

  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedIndices([]);
  };

  const togglePhotoSelection = (index: number) => {
    if (selectedIndices.includes(index)) {
      const newSelection = selectedIndices.filter((i) => i !== index);
      setSelectedIndices(newSelection);
      if (newSelection.length === 0) setIsSelectionMode(false);
    } else {
      setSelectedIndices([...selectedIndices, index]);
    }
  };

  const handleLongPressPhoto = (index: number) => {
    if (activeTab === "database") return;
    if (!isSelectionMode) {
      setIsSelectionMode(true);
      setSelectedIndices([index]);
    }
  };

  const executeBatchDelete = async () => {
    setShowDeleteModal(false);
    if (activeTab === "pending") {
      setGlobalLoadingText("Deleting Photo(s)...");
      setTimeout(() => {
        const updatedPhotos = photos.filter(
          (_, index) => !selectedIndices.includes(index),
        );
        syncPhotos(updatedPhotos);
        setIsSelectionMode(false);
        setSelectedIndices([]);
        setSelectedPhotoIndex(null);
        setGlobalLoadingText(null);
      }, 1000);
    }
  };

  const handleAnalyzePhoto = async (index: number) => {
    setAnalyzingIndex(index);

    try {
      const photoToAnalyze = photos[index];
      if (!photoToAnalyze.base64) throw new Error("No Base64 data available");

      const spaceUrl =
        photoToAnalyze.hazardType === "Structural"
          ? process.env.EXPO_PUBLIC_UCS || ""
          : process.env.EXPO_PUBLIC_UCE || "";

      const aiRes = await fetch(spaceUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          photos: [{ image_base64: photoToAnalyze.base64 }],
        }),
      });

      if (!aiRes.ok) throw new Error("AI_ERROR");
      const aiData = await aiRes.json();

      const updatedPhotos = [...photos];
      const rejectionReason = getRejectionReason(aiData);

      if (rejectionReason) {
        updatedPhotos[index].analysisStatus = "invalid";
        updatedPhotos[index].rejectionReason = rejectionReason;
      } else {
        updatedPhotos[index].analysisStatus = "valid";
        updatedPhotos[index].cooldownUntil = Date.now() + 15000;
        updatedPhotos[index].rejectionReason = undefined;
      }
      syncPhotos(updatedPhotos);
    } catch (error) {
      console.error("Gallery Analysis Error:", error);
      const updatedPhotos = [...photos];
      updatedPhotos[index].analysisStatus = "invalid";
      updatedPhotos[index].rejectionReason = "Server or Network Error";
      syncPhotos(updatedPhotos);
    } finally {
      setAnalyzingIndex(null);
    }
  };

  const analyzableCount = photos.filter(
    (p) => p.analysisStatus !== "valid",
  ).length;

  const cancelAnalyzeAll = () => {
    const run = batchRunRef.current;
    if (!run) return;
    run.cancelled = true;
    run.controller?.abort();
  };

  const handleAnalyzeAll = async () => {
    if (globalLoadingText !== null || analyzingIndex !== null) return;

    const targets = photos
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.analysisStatus !== "valid");
    if (targets.length === 0) return;

    const run = {
      cancelled: false,
      controller: null as AbortController | null,
    };
    batchRunRef.current = run;
    setIsBatchAnalyzing(true);

    // Work on a local copy so each result builds on the last one
    const working = [...photos];
    let okCount = 0;
    let failCount = 0;

    try {
      for (let n = 0; n < targets.length; n++) {
        if (run.cancelled) break;
        const { i } = targets[n];

        setGlobalLoadingText(
          `Analyzing photo ${n + 1} of ${targets.length}...`,
        );
        const controller = new AbortController();
        run.controller = controller;

        try {
          const reason = await requestAnalysis(working[i], controller.signal);
          if (reason) {
            working[i] = {
              ...working[i],
              analysisStatus: "invalid",
              rejectionReason: reason,
            };
            failCount++;
          } else {
            working[i] = {
              ...working[i],
              analysisStatus: "valid",
              rejectionReason: undefined,
              cooldownUntil: Date.now() + 15000,
            };
            okCount++;
          }
        } catch (error) {
          if (run.cancelled) break; // aborted by the user, leave this one as is
          console.error("Analyze All Error:", error);
          working[i] = {
            ...working[i],
            analysisStatus: "invalid",
            rejectionReason: "Server or Network Error",
          };
          failCount++;
        }

        syncPhotos([...working]); // update the list after every photo
      }
    } finally {
      batchRunRef.current = null;
      setIsBatchAnalyzing(false);
      setGlobalLoadingText(null);
    }

    if (failCount > 0 && !run.cancelled) {
      setBatchSummary({ ok: okCount, failed: failCount });
      // short delay so the loading dots finish closing first (iOS can drop a
      // modal opened in the same tick as another one closing)
      setTimeout(() => setShowBatchSummary(true), 300);
    }
  };

  const renderPhotoItem = ({
    item,
    index,
  }: {
    item: ContributionPhoto;
    index: number;
  }) => {
    const isSelected = selectedIndices.includes(index);
    const isDb = activeTab === "database";
    const isApproved = isDb && item.status === "approved";

    const rawUri = isDb
      ? item.uri ||
        (item.images && item.images.length > 0 ? item.images[0] : null)
      : item.uri;
    const imgUri: string = rawUri || "";

    const label = isDb ? item.title || `Contribution` : `Photo ${index + 1}`;
    const subLabel = isDb
      ? item.category
      : `${item.hazardType} ${item.structureType !== "Default" ? `(${item.structureType})` : ""}`;

    return (
      <TouchableOpacity
        style={[
          styles.photoRow,
          !isDb &&
            item.analysisStatus === "invalid" &&
            !isSelectionMode && {
              borderColor: "rgba(255, 107, 107, 0.4)",
              borderWidth: 1,
            },
          isSelected && { borderColor: APP_COLOR, borderWidth: 1.5 },
        ]}
        onLongPress={() => handleLongPressPhoto(index)}
        onPress={() => {
          if (isSelectionMode) {
            togglePhotoSelection(index);
          } else {
            if (!isApproved) setSelectedPhotoIndex(index);
          }
        }}
        delayLongPress={400}
        activeOpacity={isApproved ? 1 : 0.7}
        disabled={globalLoadingText !== null || isApproved}
      >
        <View style={styles.photoInfoContainer}>
          {!isApproved && (
            <View>
              {imgUri ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    if (isSelectionMode) {
                      togglePhotoSelection(index);
                    } else {
                      setFullScreenImage(imgUri);
                    }
                  }}
                >
                  <Image source={{ uri: imgUri }} style={styles.previewImage} />
                </TouchableOpacity>
              ) : (
                <View
                  style={[
                    styles.previewImage,
                    { justifyContent: "center", alignItems: "center" },
                  ]}
                >
                  <Ionicons name="image-outline" size={24} color="#666" />
                </View>
              )}

              {isSelectionMode ? (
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
              ) : (
                !isDb && (
                  <View
                    style={[
                      styles.statusDot,
                      item.analysisStatus === "valid"
                        ? { backgroundColor: "#10B981" }
                        : item.analysisStatus === "invalid"
                          ? { backgroundColor: "#FF6B6B" }
                          : { backgroundColor: "#F59E0B" },
                    ]}
                  />
                )
              )}
            </View>
          )}

          <View
            style={[styles.photoTextContainer, isApproved && { marginLeft: 0 }]}
          >
            <Text style={styles.photoLabel} numberOfLines={1}>
              {label}
            </Text>
            <Text style={styles.photoSubLabel} numberOfLines={1}>
              {subLabel}
            </Text>
          </View>

          {isDb && item.status && !isSelectionMode && (
            <View
              style={[
                styles.dbStatusPill,
                {
                  backgroundColor:
                    item.status === "approved"
                      ? "#10B981"
                      : item.status === "rejected"
                        ? "#FF6B6B"
                        : "#F59E0B",
                },
              ]}
            >
              <Text style={styles.dbStatusPillText}>
                {item.status.toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        {!isSelectionMode && !isDb && (
          <View style={styles.actionContainer}>
            {item.analysisStatus === "invalid" && (
              <TouchableOpacity
                style={styles.whyFailedButton}
                onPress={() => {
                  setInvalidReason(item.rejectionReason || "Undefined");
                  setShowInvalidModal(true);
                }}
              >
                <Ionicons name="information-circle" size={16} color="#FF6B6B" />
                <Text style={styles.whyFailedText}>Why did this fail?</Text>
              </TouchableOpacity>
            )}

            {item.analysisStatus !== "valid" && (
              <TouchableOpacity
                style={[
                  styles.analyzeButton,
                  item.analysisStatus === "invalid" &&
                    styles.analyzeButtonInvalid,
                ]}
                onPress={() => handleAnalyzePhoto(index)}
                disabled={
                  globalLoadingText !== null || analyzingIndex === index
                }
              >
                {analyzingIndex === index ? (
                  <ActivityIndicator
                    size="small"
                    color="white"
                    style={{ marginRight: 4 }}
                  />
                ) : (
                  <MaterialCommunityIcons
                    name={
                      item.analysisStatus === "invalid"
                        ? "refresh"
                        : "cube-scan"
                    }
                    size={14}
                    color="white"
                    style={{ marginRight: 4 }}
                  />
                )}
                <Text style={styles.analyzeButtonText}>
                  {analyzingIndex === index
                    ? "Analyzing"
                    : item.analysisStatus === "invalid"
                      ? "Retry"
                      : "Analyze"}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.detailsButton}
              onPress={() => setSelectedPhotoIndex(index)}
            >
              <Text style={styles.detailsButtonText}>Details</Text>
              <Ionicons
                name="chevron-forward"
                size={14}
                color="white"
                style={{ marginLeft: 4 }}
              />
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const getSelectedPhotosData = () => {
    return selectedIndices.map((index) => ({
      ...photos[index],
      originalIndex: index,
    }));
  };

  const renderContent = () => {
    if (activeTab === "database" && isLoadingDb) {
      return (
        <View style={styles.listContent}>
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </View>
      );
    }

    const dataToRender = activeTab === "pending" ? photos : dbPhotos;

    if (dataToRender.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="images-outline" size={60} color="#444" />
          <Text style={styles.emptyText}>
            {activeTab === "pending"
              ? "No photos yet."
              : "No uploaded records."}
          </Text>
          <Text style={styles.emptySubText}>
            {activeTab === "pending"
              ? "Take a photo or upload from your gallery."
              : "Submit some photos to see them here."}
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={dataToRender}
        keyExtractor={(_, index) => index.toString()}
        renderItem={renderPhotoItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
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
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          {isSelectionMode ? (
            <TouchableOpacity
              onPress={toggleSelectionMode}
              style={styles.closeButton}
            >
              <Text style={styles.headerActionText}>Cancel</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="chevron-down" size={28} color="white" />
            </TouchableOpacity>
          )}

          <Text style={styles.headerTitle}>
            {isSelectionMode ? `${selectedIndices.length} Selected` : "Gallery"}
          </Text>

          {isSelectionMode ? (
            <TouchableOpacity
              style={styles.headerRightAction}
              onPress={() => setSelectedIndices(photos.map((_, i) => i))}
            >
              <Text style={styles.headerActionText}>All</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.headerRightAction}
              onPress={toggleSelectionMode}
              disabled={activeTab === "database" || photos.length === 0}
            >
              <Text
                style={[
                  styles.headerActionText,
                  (activeTab === "database" || photos.length === 0) && {
                    color: "#555",
                  },
                ]}
              >
                {activeTab === "pending" ? "Select" : ""}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === "pending" && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab("pending")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "pending" && styles.tabTextActive,
              ]}
            >
              Pending ({photos.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === "database" && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab("database")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "database" && styles.tabTextActive,
              ]}
            >
              Submitted
            </Text>
          </TouchableOpacity>
        </View>

        {!isSelectionMode && activeTab === "pending" && (
          <View style={styles.uploadContainer}>
            <TouchableOpacity
              style={[
                styles.uploadButton,
                photos.length + dbWeeklyCount >= MAX_PHOTOS &&
                  styles.uploadButtonDisabled,
              ]}
              onPress={handleUploadFromGallery}
              disabled={
                photos.length + dbWeeklyCount >= MAX_PHOTOS ||
                globalLoadingText !== null
              }
            >
              <Ionicons name="image-outline" size={22} color="white" />
              <Text style={styles.uploadButtonText}>Upload from Phone</Text>
            </TouchableOpacity>
          </View>
        )}

        {renderContent()}

        {!isSelectionMode && activeTab === "pending" && analyzableCount > 0 && (
          <View style={styles.floatingAnalyzeBar}>
            <TouchableOpacity
              style={styles.analyzeAllButton}
              onPress={handleAnalyzeAll}
              disabled={globalLoadingText !== null || analyzingIndex !== null}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons
                name="cube-scan"
                size={20}
                color="white"
              />
              <Text style={styles.analyzeAllText}>
                Analyze All ({analyzableCount})
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {isSelectionMode &&
          selectedIndices.length > 0 &&
          activeTab === "pending" && (
            <View style={styles.floatingDeleteBar}>
              <TouchableOpacity
                style={styles.batchDeleteButton}
                onPress={() => setShowDeleteModal(true)}
              >
                <Ionicons name="trash-outline" size={20} color="white" />
                <Text style={styles.batchDeleteText}>Delete Selected</Text>
              </TouchableOpacity>
            </View>
          )}
      </SafeAreaView>

      {selectedPhotoIndex !== null && (
        <UserContributionDetails
          visible={selectedPhotoIndex !== null}
          photo={
            activeTab === "pending"
              ? photos[selectedPhotoIndex]
              : dbPhotos[selectedPhotoIndex]
          }
          photoIndex={selectedPhotoIndex}
          isDatabaseItem={activeTab === "database"}
          onClose={() => setSelectedPhotoIndex(null)}
          onSave={(updatedPhoto) =>
            handleUpdatePhoto(selectedPhotoIndex, updatedPhoto)
          }
          onDelete={() => {
            setSelectedIndices([selectedPhotoIndex]);
            setShowDeleteModal(true);
          }}
        />
      )}

      <LoadingDots
        visible={globalLoadingText !== null}
        label={globalLoadingText || ""}
        onCancel={isBatchAnalyzing ? cancelAnalyzeAll : undefined}
      />

      <UserContributionAnalyzeInvalidModal
        visible={showBatchSummary}
        title="Some Photos Failed"
        message={`${batchSummary.ok} passed and ${batchSummary.failed} failed.\n\nTap "Why did this fail?" on a failed photo to see the reason, then retry it or edit its details.`}
        onClose={() => setShowBatchSummary(false)}
      />

      <UserContributionAnalyzeInvalidModal
        visible={showInvalidModal}
        reason={
          invalidReason && invalidReason !== "Undefined" ? invalidReason : null
        }
        onClose={() => {
          setShowInvalidModal(false);
          setInvalidReason(null);
        }}
      />

      <UserContributionDeletePhoto
        visible={showDeleteModal}
        selectedPhotos={getSelectedPhotosData()}
        onConfirm={executeBatchDelete}
        onCancel={() => {
          setShowDeleteModal(false);
          if (selectedPhotoIndex !== null) setSelectedIndices([]);
        }}
      />

      <FileStoragePermission
        visible={showFileStoragePermission}
        onAllow={() => {
          setShowFileStoragePermission(false);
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
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1A1A1A" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  closeButton: { padding: 5, minWidth: 60 },
  headerTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
  headerRightAction: { padding: 5, minWidth: 60, alignItems: "flex-end" },
  headerActionText: { color: APP_COLOR, fontSize: 16, fontWeight: "600" },
  tabContainer: {
    flexDirection: "row",
    marginHorizontal: 15,
    marginTop: 15,
    backgroundColor: "#2A2A2A",
    padding: 5,
    borderRadius: 12,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
  },
  tabButtonActive: { backgroundColor: APP_COLOR },
  tabText: { color: "#9A9A9A", fontWeight: "600", fontSize: 14 },
  tabTextActive: { color: "white", fontWeight: "bold" },
  uploadContainer: { padding: 15, paddingBottom: 5, borderBottomWidth: 0 },
  uploadButton: {
    flexDirection: "row",
    backgroundColor: APP_COLOR,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  uploadButtonDisabled: { backgroundColor: "#555" },
  uploadButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
  listContent: { padding: 15, paddingBottom: 130 },
  photoRow: {
    flexDirection: "column",
    backgroundColor: "#222222",
    padding: 14,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.03)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 4,
  },
  photoInfoContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  previewImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: "#444",
  },
  statusDot: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#222",
  },
  checkbox: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#888",
    backgroundColor: "#222",
    justifyContent: "center",
    alignItems: "center",
  },

  floatingAnalyzeBar: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: "rgba(30, 30, 30, 0.95)",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    marginBottom: 20,
  },
  analyzeAllButton: {
    flexDirection: "row",
    backgroundColor: "#F59E0B",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  analyzeAllText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },

  checkboxSelected: { backgroundColor: APP_COLOR, borderColor: APP_COLOR },
  photoTextContainer: { marginLeft: 12, flex: 1, paddingRight: 8 },
  photoLabel: { color: "white", fontSize: 16, fontWeight: "600" },
  photoSubLabel: { color: "#9A9A9A", fontSize: 13, marginTop: 4 },
  dbStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 8,
  },
  dbStatusPillText: { color: "white", fontSize: 10, fontWeight: "bold" },
  actionContainer: {
    flexDirection: "row",
    flexWrap: "wrap", // new: lets items drop to the next line
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
    width: "100%",
  },
  whyFailedButton: {
    flexDirection: "row",
    alignItems: "center",
    flexBasis: "100%", // new: takes its own full-width line
    marginBottom: 10, // replaces marginRight: "auto"
    padding: 4,
  },
  whyFailedText: {
    color: "#FF6B6B",
    fontSize: 12,
    marginLeft: 4,
    fontWeight: "600",
  },
  analyzeButton: {
    flexDirection: "row",
    backgroundColor: "#F59E0B",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginRight: 8,
    minWidth: 85,
    alignItems: "center",
    justifyContent: "center",
  },
  analyzeButtonInvalid: { backgroundColor: "#FF6B6B" },
  analyzeButtonText: { color: "white", fontSize: 13, fontWeight: "bold" },
  detailsButton: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  detailsButtonText: { color: "white", fontSize: 13, fontWeight: "600" },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 15,
  },
  emptySubText: {
    color: "#888",
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
  floatingDeleteBar: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: "rgba(30, 30, 30, 0.95)",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.3)",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
    marginBottom: 20,
  },
  batchDeleteButton: {
    flexDirection: "row",
    backgroundColor: "#FF6B6B",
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
});
