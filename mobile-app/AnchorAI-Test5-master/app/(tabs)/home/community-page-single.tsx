import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import NetInfo from "@react-native-community/netinfo";
import {
  Alert,
  Animated,
  Dimensions,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  RefreshControl,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";
import CommunityDeleteMyPost from "../../components/CommunityDeleteMyPost";
import CommunityReportCommentModal from "../../components/CommunityReportCommentModal";
import CommunityReportSuccess from "../../components/CommunityReportSuccess";
import CommunityDeleteCommentModal from "../../components/CommunityDeleteCommentModal";
import AlreadyReportedComment from "../../components/AlreadyReportedComment";
import LoadingDots from "../../components/LoadingDots";
import CameraPermission from "../../components/CameraPermission";
import FileStoragePermission from "../../components/FileStoragePermission";
import CommunityOfflineCommentQueueModal from "../../components/CommunityOfflineCommentQueueModal";
import { getSocket } from "../../utils/socket";
import { hasAskedGalleryPermission } from "../../utils/galleryPermission";
import OfflineModeAccount from "../../components/OfflineModeAccount";

let isNavigating = false;
const withPreventDoubleTap = (func: any) => {
  return (...args: any[]) => {
    if (isNavigating) return;
    isNavigating = true;
    setTimeout(() => {
      isNavigating = false;
    }, 500);
    func(...args);
  };
};

const API_URL = `${process.env.EXPO_PUBLIC_MB}/api`;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const screenWidth = Dimensions.get("window").width;

const getDisplayAuthorName = (item: any, fallback = "Anonymous"): string => {
  if (
    item?.isAuthorArchived ||
    String(item?.authorAdminStatus || item?.adminStatus || "")
      .trim()
      .toLowerCase() === "archived" ||
    String(item?.authorName || "")
      .trim()
      .toUpperCase() === "DEACTIVATED USER"
  ) {
    return "DEACTIVATED USER";
  }
  return item?.authorName || fallback;
};

const fetchWithTimeout = async (
  url: string,
  options: any = {},
  timeout = 8000,
) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
};

const SkeletonBlock = ({
  width,
  height,
  borderRadius = 10,
  style,
  isDarkMode,
}: any) => {
  const anim = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [anim]);
  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: isDarkMode ? "#334155" : "#E2E8F0",
          opacity: anim,
        },
        style,
      ]}
    />
  );
};

const PostDetailSkeleton = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <View style={{ paddingTop: 10 }}>
    <View style={{ paddingHorizontal: 20 }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 15,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            flex: 1,
            marginRight: 12,
          }}
        >
          <SkeletonBlock
            width={42}
            height={42}
            borderRadius={21}
            isDarkMode={isDarkMode}
            style={{ marginRight: 12 }}
          />
          <View style={{ flex: 1 }}>
            <SkeletonBlock
              width={120}
              height={13}
              borderRadius={6}
              isDarkMode={isDarkMode}
              style={{ marginBottom: 6 }}
            />
            <SkeletonBlock
              width={75}
              height={10}
              borderRadius={5}
              isDarkMode={isDarkMode}
            />
          </View>
        </View>
        <SkeletonBlock
          width={85}
          height={28}
          borderRadius={20}
          isDarkMode={isDarkMode}
        />
      </View>
      <SkeletonBlock
        width="85%"
        height={18}
        borderRadius={7}
        isDarkMode={isDarkMode}
        style={{ marginBottom: 8 }}
      />
      <SkeletonBlock
        width="60%"
        height={18}
        borderRadius={7}
        isDarkMode={isDarkMode}
        style={{ marginBottom: 15 }}
      />
      <SkeletonBlock
        width="100%"
        height={12}
        borderRadius={5}
        isDarkMode={isDarkMode}
        style={{ marginBottom: 6 }}
      />
      <SkeletonBlock
        width="95%"
        height={12}
        borderRadius={5}
        isDarkMode={isDarkMode}
        style={{ marginBottom: 15 }}
      />
    </View>
    <SkeletonBlock
      width="100%"
      height={300}
      borderRadius={0}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 15 }}
    />
  </View>
);

const mapComments = (rawComments: any[]) =>
  (rawComments || []).map((c: any, index: number) => ({
    ...c,
    authorName: getDisplayAuthorName(c, "Anonymous"),
    localId: c._id || String(index),
    likes: Array.isArray(c.likes) ? c.likes : [],
    replies: (c.replies || []).map((r: any, rIndex: number) => ({
      ...r,
      authorName: getDisplayAuthorName(r, "Anonymous"),
      localId: r._id || `${c._id}-reply-${rIndex}`,
      likes: Array.isArray(r.likes) ? r.likes : [],
    })),
  }));

export default function CommunityPageSingle() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isDarkMode } = useTheme();

  const { user } = useUser();
  const clerkEmail = user?.primaryEmailAddress?.emailAddress;

  const safeBack = withPreventDoubleTap(() => router.back());
  const safePush = withPreventDoubleTap((route: any) => router.push(route));

  const [deleteCommentPayload, setDeleteCommentPayload] = useState<{
    commentId: string;
    isReply: boolean;
    parentId?: string;
  } | null>(null);

  const [post, setPost] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [isPostingComment, setIsPostingComment] = useState(false);
  const [isReportingComment, setIsReportingComment] = useState(false);
  const [isDeletingComment, setIsDeletingComment] = useState(false);
  const [isDeletingPost, setIsDeletingPost] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const [accountId, setAccountId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState<string>("Anonymous");

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isPostLiked, setIsPostLiked] = useState(false);
  const [postLikesCount, setPostLikesCount] = useState(0);
  const [isPostSaved, setIsPostSaved] = useState(false);

  const [showCameraPermission, setShowCameraPermission] = useState(false);
  const [showFileStoragePermission, setShowFileStoragePermission] =
    useState(false);

  const [showOfflineCommentModal, setShowOfflineCommentModal] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);

  const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);
  const [viewerImage, setViewerImage] = useState<string | null>(null);
  const [attachedImageUri, setAttachedImageUri] = useState<string | null>(null);
  const [attachedImageBase64, setAttachedImageBase64] = useState<string | null>(
    null,
  );

  const [replyingTo, setReplyingTo] = useState<{
    parentCommentId: string;
    replyToName: string;
    replyToAccountId: string;
  } | null>(null);

  const [expandedReplies, setExpandedReplies] = useState<
    Record<string, boolean>
  >({});

  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [alreadyReportedVisible, setAlreadyReportedVisible] = useState(false);
  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(
    null,
  );

  const scrollViewRef = useRef<ScrollView>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(screenWidth);
  const [headerHeight, setHeaderHeight] = useState(0);

  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const androidKeyboardHeight = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const keyboardWillShowListener = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      (e) => {
        setKeyboardVisible(true);
        if (Platform.OS === "android") {
          Animated.timing(androidKeyboardHeight, {
            toValue: e.endCoordinates?.height ?? 0,
            duration: 200,
            useNativeDriver: false,
          }).start();
        }
      },
    );
    const keyboardWillHideListener = Keyboard.addListener(
      "keyboardDidHide",
      () => {
        setKeyboardVisible(false);
        if (Platform.OS === "android") {
          Animated.timing(androidKeyboardHeight, {
            toValue: 0,
            duration: 200,
            useNativeDriver: false,
          }).start();
        }
      },
    );
    return () => {
      keyboardWillHideListener.remove();
      keyboardWillShowListener.remove();
    };
  }, []);

  const scrollToIndex = (index: number) => {
    if (
      scrollViewRef.current &&
      post?.images &&
      index >= 0 &&
      index < post.images.length
    ) {
      scrollViewRef.current.scrollTo({
        x: index * containerWidth,
        y: 0,
        animated: true,
      });
      setCurrentImageIndex(index);
    }
  };

  const initData = useCallback(async () => {
    if (!params.id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const cachedEmail = await AsyncStorage.getItem("userEmail");
      const finalEmail = clerkEmail || cachedEmail || null;
      let currentAccountId = null;

      if (finalEmail) {
        try {
          const resAccount = await fetchWithTimeout(
            `${API_URL}/accounts/by-email?email=${encodeURIComponent(finalEmail)}`,
            { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
            6000,
          );
          const accText = await resAccount.text();
          if (resAccount.ok && accText.trim().startsWith("{")) {
            const accData = JSON.parse(accText);
            if (accData.success) {
              currentAccountId = accData.data._id;
              setAccountId(currentAccountId);
              setAuthorName(
                `${accData.data.firstName} ${accData.data.lastName}`,
              );
            }
          }
        } catch (e) {
          console.error("Failed to load user account safely:", e);
        }
      }

      const resPost = await fetchWithTimeout(
        `${API_URL}/community/post/${params.id}`,
        { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
        8000,
      );
      const postText = await resPost.text();

      try {
        const postData = JSON.parse(postText);
        if (postData.success) {
          const resolvedPostAuthor = getDisplayAuthorName(
            postData.data,
            "Unknown",
          );
          setPost({
            ...postData.data,
            authorName: resolvedPostAuthor,
            isAuthorArchived: resolvedPostAuthor === "DEACTIVATED USER",
          });
          const fetchedLikes = postData.data.likes || [];
          setPostLikesCount(fetchedLikes.length);
          if (currentAccountId) {
            if (fetchedLikes.includes(currentAccountId)) setIsPostLiked(true);
            if ((postData.data.savedBy || []).includes(currentAccountId))
              setIsPostSaved(true);
          }
          const mappedComments = mapComments(postData.data.comments);
          setComments(mappedComments);
        }
      } catch (e) {
        console.error("Failed to parse post data", e);
      }
    } catch (error) {
      console.error("Failed to load single post details", error);
    } finally {
      setIsLoading(false);
    }
  }, [params.id, clerkEmail]);

  useEffect(() => {
    initData();
  }, [initData]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await initData();
    setIsRefreshing(false);
  }, [initData]);

  const accountIdRef = useRef<string | null>(null);
  useEffect(() => {
    accountIdRef.current = accountId;
  }, [accountId]);

  useEffect(() => {
    if (!params.id) return;
    let socket: any;
    try {
      socket = getSocket();
      if (!socket) return;
      const postId = String(params.id);
      socket.emit("join_post", postId);

      const handlePostUpdate = (data: any) => {
        if (!data || data.postId !== postId) return;
        if (data.likes) {
          setPostLikesCount(data.likes.length);
          setIsPostLiked(
            accountIdRef.current
              ? data.likes.includes(accountIdRef.current)
              : false,
          );
        }
        if (data.comments) setComments(mapComments(data.comments));
      };

      const handleCommunityUpdate = () => {
        initData();
      };

      socket.on("post_update", handlePostUpdate);
      socket.on("community_update", handleCommunityUpdate);
      return () => {
        socket.emit("leave_post", postId);
        socket.off("post_update", handlePostUpdate);
        socket.off("community_update", handleCommunityUpdate);
      };
    } catch (err) {
      console.error("Websocket initialization error:", err);
    }
  }, [params.id, initData]);

  const takeCommentPhoto = () => setShowCameraPermission(true);

  const launchCommentCamera = async () => {
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setAttachedImageUri(result.assets[0].uri);
      setAttachedImageBase64(
        `data:image/jpeg;base64,${result.assets[0].base64}`,
      );
    }
  };

  const pickCommentImage = async () => {
    const alreadyAsked = await hasAskedGalleryPermission();
    if (!alreadyAsked) {
      setShowFileStoragePermission(true);
      return;
    }
    launchCommentGallery();
  };

  const launchCommentGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setAttachedImageUri(result.assets[0].uri);
      setAttachedImageBase64(
        `data:image/jpeg;base64,${result.assets[0].base64}`,
      );
    }
  };

  const handleSendComment = async () => {
    if (
      (!newComment.trim() && !attachedImageBase64) ||
      !accountId ||
      isPostingComment
    )
      return;

    setIsPostingComment(true);
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const isReply = !!replyingTo;
      const endpoint = isReply
        ? `${API_URL}/community/${params.id}/comment/${replyingTo.parentCommentId}/reply`
        : `${API_URL}/community/${params.id}/comment`;

      const finalCommentText = isReply
        ? `@${replyingTo.replyToName} ${newComment}`
        : newComment;

      const payload = {
        accountId,
        text: finalCommentText,
        imageBase64: attachedImageBase64,
        replyToAccountId: isReply ? replyingTo.replyToAccountId : undefined,
        postId: params.id,
        parentCommentId: isReply ? replyingTo.parentCommentId : undefined,
        isReply: isReply,
        endpoint: endpoint,
        offlineId: Date.now().toString(),
      };

      const netInfo = await NetInfo.fetch();
      let isSuccess = false;

      if (netInfo.isConnected) {
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify(payload),
            signal: abortController.signal,
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            Alert.alert(
              "Server Error",
              errData.error || "Server unreachable or returned an error.",
            );
            setIsPostingComment(false);
            return;
          }

          const rawText = await res.text();
          const data = JSON.parse(rawText);

          if (data.success) {
            isSuccess = true;
            setComments(mapComments(data.data));
            setNewComment("");
            setAttachedImageUri(null);
            setAttachedImageBase64(null);

            if (replyingTo) {
              setExpandedReplies((prev) => ({
                ...prev,
                [replyingTo.parentCommentId]: true,
              }));
            }
            setReplyingTo(null);
          } else {
            Alert.alert("Error", data.error || "Failed to post comment.");
            setIsPostingComment(false);
            return;
          }
        } catch (e: any) {
          if (e.name === "AbortError") {
            console.log("Comment request was completely aborted by user.");
            return;
          }
          console.log("Fetch failed, queuing comment offline:", e);
        }
      }

      if (!isSuccess) {
        const queueStr = await AsyncStorage.getItem(
          "pending-community-comments",
        );
        let queue = queueStr ? JSON.parse(queueStr) : [];

        const isDuplicate = queue.some(
          (item: any) =>
            item.text === payload.text && item.postId === payload.postId,
        );

        if (!isDuplicate) {
          queue.push(payload);
          await AsyncStorage.setItem(
            "pending-community-comments",
            JSON.stringify(queue),
          );
        }

        setShowOfflineCommentModal(true);

        setNewComment("");
        setAttachedImageUri(null);
        setAttachedImageBase64(null);
        setReplyingTo(null);
      }
    } catch (error) {
      console.error("Error adding comment", error);
    } finally {
      setIsPostingComment(false);
      abortControllerRef.current = null;
    }
  };

  const toggleReplies = (commentId: string) => {
    setExpandedReplies((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  const handleTogglePostLike = async () => {
    if (!accountId || !params.id) return;
    const wasLiked = isPostLiked;
    setIsPostLiked(!wasLiked);
    setPostLikesCount((prev) => (wasLiked ? prev - 1 : prev + 1));
    try {
      const res = await fetch(`${API_URL}/community/${params.id}/like`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId }),
      });
      const data = await res.json();
      if (data.success) {
        setIsPostLiked(data.isLiked);
        setPostLikesCount(data.likes);
      } else {
        setIsPostLiked(wasLiked);
        setPostLikesCount((prev) => (wasLiked ? prev + 1 : prev - 1));
      }
    } catch (error) {
      setIsPostLiked(wasLiked);
      setPostLikesCount((prev) => (wasLiked ? prev + 1 : prev - 1));
    }
  };

  const handleTogglePostSave = async () => {
    if (!accountId || !params.id) return;

    const wasSaved = isPostSaved;
    setIsPostSaved(!wasSaved); // Optimistic UI Update

    try {
      const res = await fetch(`${API_URL}/community/${params.id}/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId }),
      });

      if (!res.ok) throw new Error("Failed to save on server");

      const data = await res.json();
      if (data.success) {
        setIsPostSaved(data.isSaved);
      } else {
        setIsPostSaved(wasSaved); // Revert
      }
    } catch (error) {
      console.error("Error toggling single post save:", error);
      setIsPostSaved(wasSaved); // Revert on failure
    }
  };
  const handleLikeComment = async (
    commentId: string,
    isReply: boolean = false,
    parentId?: string,
  ) => {
    if (!accountId || !params.id) return;
    setComments((prev) =>
      prev.map((c) => {
        if (!isReply && c.localId === commentId) {
          const isLiked = c.likes?.includes(accountId);
          const newLikes = isLiked
            ? (c.likes || []).filter((id: string) => id !== accountId)
            : [...(c.likes || []), accountId];
          return { ...c, likes: newLikes };
        } else if (isReply && c.localId === parentId) {
          return {
            ...c,
            replies: (c.replies || []).map((r: any) => {
              if (r.localId === commentId) {
                const isLiked = r.likes?.includes(accountId);
                const newLikes = isLiked
                  ? (r.likes || []).filter((id: string) => id !== accountId)
                  : [...(r.likes || []), accountId];
                return { ...r, likes: newLikes };
              }
              return r;
            }),
          };
        }
        return c;
      }),
    );
    try {
      const endpoint = isReply
        ? `${API_URL}/community/${params.id}/comment/${parentId}/reply/${commentId}/like`
        : `${API_URL}/community/${params.id}/comment/${commentId}/like`;
      await fetch(endpoint, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId }),
      });
    } catch (error) {
      console.error("Error syncing comment like:", error);
    }
  };

  const handleDeleteComment = (
    commentId: string,
    isReply: boolean = false,
    parentId?: string,
  ) => {
    setDeleteCommentPayload({ commentId, isReply, parentId });
  };

  const executeDeleteComment = async () => {
    if (!deleteCommentPayload) return;

    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      setDeleteCommentPayload(null);
      setShowOfflineModal(true);
      return;
    }

    const { commentId, isReply, parentId } = deleteCommentPayload;
    setDeleteCommentPayload(null);
    setIsDeletingComment(true);

    try {
      const endpoint = isReply
        ? `${API_URL}/community/${params.id}/comments/${parentId}/replies/${commentId}`
        : `${API_URL}/community/${params.id}/comments/${commentId}`;

      const res = await fetch(endpoint, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        Alert.alert(
          "Server Error",
          errData.error || "Server unreachable or returned an error.",
        );
        return;
      }

      const rawText = await res.text();
      const data = JSON.parse(rawText);

      if (data.success) {
        setComments((prev) => {
          if (isReply) {
            return prev.map((c) => {
              if (c.localId === parentId) {
                return {
                  ...c,
                  replies: c.replies.filter(
                    (r: any) => r.localId !== commentId,
                  ),
                };
              }
              return c;
            });
          } else {
            return prev.filter((c) => c.localId !== commentId);
          }
        });
      } else {
        Alert.alert("Error", data.error || "Failed to delete comment");
      }
    } catch (e) {
      Alert.alert("Error", "Could not delete comment");
    } finally {
      setIsDeletingComment(false);
    }
  };

  const handleOpenReport = (commentId: string) => {
    setSelectedCommentId(commentId);
    setReportModalVisible(true);
  };

  const handleSubmitReport = async (reason: string) => {
    if (!accountId || !selectedCommentId || !params.id) return;

    setIsReportingComment(true);

    try {
      const res = await fetch(
        `${API_URL}/community/${params.id}/comment/${selectedCommentId}/report`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ accountId, authorName, reason }),
        },
      );
      const data = await res.json();

      setIsReportingComment(false);

      if (data.success) {
        setReportModalVisible(false);
        setSelectedCommentId(null);
        setTimeout(() => {
          setSuccessModalVisible(true);
        }, 300);
      } else if (data.code === "ALREADY_REPORTED") {
        setReportModalVisible(false);
        setSelectedCommentId(null);
        setTimeout(() => {
          setAlreadyReportedVisible(true);
        }, 300);
      } else {
        Alert.alert("Error", data.error || "Failed to submit report.");
      }
    } catch (error) {
      setIsReportingComment(false);
      Alert.alert("Error", "Could not submit report. Please try again.");
    }
  };

  const promptDeletePost = () => setShowDeleteModal(true);

  const handleConfirmDelete = async () => {
    if (!accountId || !params.id) return;

    setShowDeleteModal(false);
    setIsDeletingPost(true);

    try {
      const res = await fetch(`${API_URL}/community/${params.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId }),
      });
      const data = await res.json();
      if (data.success) router.back();
      else Alert.alert("Error", data.error || "Failed to delete post.");
    } catch (error) {
      Alert.alert("Error", "Failed to delete post.");
    } finally {
      setIsDeletingPost(false);
    }
  };

  const getTotalCommentsCount = (commentsArr: any[]) => {
    return commentsArr.reduce(
      (acc, c) => acc + 1 + (c.replies?.length || 0),
      0,
    );
  };

  const renderHeader = () => {
    if (!post) return null;
    const postAuthor = getDisplayAuthorName(post, "Unknown");
    const postTime = post.createdAt
      ? new Date(post.createdAt).toLocaleDateString()
      : "Just now";
    const totalCommentsNum = getTotalCommentsCount(comments);

    return (
      <View style={styles.postDetailsContainer}>
        <View style={{ paddingHorizontal: 20 }}>
          <View style={styles.modernCardHeader}>
            <View style={styles.authorRow}>
              <View
                style={[
                  styles.avatarPlaceholder,
                  isDarkMode && darkStyles.inputBg,
                ]}
              >
                <Text
                  style={[
                    styles.avatarInitial,
                    isDarkMode && darkStyles.textMuted,
                  ]}
                >
                  {postAuthor.charAt(0)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.authorName,
                    isDarkMode && darkStyles.textLight,
                  ]}
                  numberOfLines={1}
                >
                  {postAuthor}
                </Text>
                <Text
                  style={[styles.timeText, isDarkMode && darkStyles.textMuted]}
                >
                  {postTime}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.locationPill,
                isDarkMode && darkStyles.darkAccentWrapper,
              ]}
            >
              <Ionicons name="location" size={12} color="#DE4A5B" />
              <Text style={styles.locationPillText} numberOfLines={1}>
                {post.barangay}
              </Text>
            </View>
          </View>

          <Text
            style={[styles.modernTitle, isDarkMode && darkStyles.textLight]}
          >
            {post.title}
          </Text>
          <Text
            style={[styles.description, isDarkMode && darkStyles.textMuted]}
          >
            {post.description}
          </Text>
        </View>

        {post.images && post.images.length > 0 && (
          <View
            style={[styles.imageGrid]}
            onLayout={(e) => {
              const { width } = e.nativeEvent.layout;
              if (width > 0 && width !== containerWidth)
                setContainerWidth(width);
            }}
          >
            <ScrollView
              ref={scrollViewRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              bounces={false}
              onMomentumScrollEnd={(event) => {
                const newIndex = Math.round(
                  event.nativeEvent.contentOffset.x / containerWidth,
                );
                if (newIndex !== currentImageIndex)
                  setCurrentImageIndex(newIndex);
              }}
            >
              {post.images.map((item: string, index: number) => (
                <Pressable
                  key={String(index)}
                  style={{ width: containerWidth }}
                  onPress={() => {
                    setViewerImage(null);
                    setIsImageViewerVisible(true);
                  }}
                >
                  <Image source={{ uri: item }} style={styles.postImage} />
                </Pressable>
              ))}
            </ScrollView>
            {currentImageIndex > 0 && (
              <Pressable
                style={styles.imageNavButtonLeft}
                onPress={() => scrollToIndex(currentImageIndex - 1)}
              >
                <Ionicons name="chevron-back" size={24} color="#FFF" />
              </Pressable>
            )}
            {currentImageIndex < post.images.length - 1 && (
              <Pressable
                style={styles.imageNavButtonRight}
                onPress={() => scrollToIndex(currentImageIndex + 1)}
              >
                <Ionicons name="chevron-forward" size={24} color="#FFF" />
              </Pressable>
            )}
            {post.images.length > 1 && (
              <View style={styles.paginationDotsContainer}>
                {post.images.map((_: any, index: number) => (
                  <View
                    key={index}
                    style={[
                      styles.paginationDot,
                      currentImageIndex === index && styles.paginationDotActive,
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        )}

        <View style={{ paddingHorizontal: 20 }}>
          {params.source === "manage" ? (
            <View
              style={[
                styles.modernInteractionRow,
                isDarkMode && darkStyles.borderTopDark,
              ]}
            >
              <View style={styles.softButtonRow}>
                <View
                  style={[
                    styles.softButtonRed,
                    { backgroundColor: isDarkMode ? "#1E293B" : "#F1F5F9" },
                  ]}
                >
                  <Ionicons
                    name="heart-outline"
                    size={18}
                    color={isDarkMode ? "#94A3B8" : "#888"}
                  />
                  <Text
                    style={[
                      styles.softButtonTextRed,
                      { color: isDarkMode ? "#94A3B8" : "#888" },
                    ]}
                  >
                    {postLikesCount}
                  </Text>
                </View>
                <View
                  style={[
                    styles.softButtonBlue,
                    isDarkMode && darkStyles.darkBlueWrapper,
                  ]}
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={18}
                    color="#007BFF"
                  />
                  <Text style={styles.softButtonTextBlue}>
                    {totalCommentsNum}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Pressable
                  style={[
                    styles.manageActionBtn,
                    styles.editActionBtn,
                    isDarkMode && darkStyles.darkBlueWrapper,
                  ]}
                  onPress={() =>
                    safePush({
                      pathname: "/(tabs)/home/community-page-edit-post",
                      params: { id: String(params.id) },
                    })
                  }
                >
                  <Ionicons name="pencil" size={16} color="#3B82F6" />
                  <Text style={styles.editActionText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.manageActionBtn,
                    styles.deleteActionBtn,
                    isDarkMode && { backgroundColor: "#2A161A" },
                  ]}
                  onPress={promptDeletePost}
                >
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                  <Text style={styles.deleteActionText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.modernInteractionRow,
                isDarkMode && darkStyles.borderTopDark,
              ]}
            >
              <View style={styles.softButtonRow}>
                <Pressable
                  style={[
                    styles.softButtonRed,
                    isDarkMode && darkStyles.darkAccentWrapper,
                    !isPostLiked && {
                      backgroundColor: isDarkMode ? "#1E293B" : "#F1F5F9",
                    },
                  ]}
                  onPress={handleTogglePostLike}
                >
                  <Ionicons
                    name={isPostLiked ? "heart" : "heart-outline"}
                    size={18}
                    color={
                      isPostLiked ? "#DE4A5B" : isDarkMode ? "#94A3B8" : "#888"
                    }
                  />
                  <Text
                    style={[
                      styles.softButtonTextRed,
                      !isPostLiked && {
                        color: isDarkMode ? "#94A3B8" : "#888",
                      },
                    ]}
                  >
                    {postLikesCount}
                  </Text>
                </Pressable>
                <View
                  style={[
                    styles.softButtonBlue,
                    isDarkMode && darkStyles.darkBlueWrapper,
                  ]}
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={18}
                    color="#007BFF"
                  />
                  <Text style={styles.softButtonTextBlue}>
                    {totalCommentsNum}
                  </Text>
                </View>
              </View>
              <Pressable onPress={handleTogglePostSave} style={{ padding: 4 }}>
                <Ionicons
                  name={isPostSaved ? "bookmark" : "bookmark-outline"}
                  size={22}
                  color={
                    isPostSaved ? "#C53646" : isDarkMode ? "#64748B" : "#888"
                  }
                />
              </Pressable>
            </View>
          )}
          <Text
            style={[
              styles.commentsSectionTitle,
              isDarkMode && darkStyles.textLight,
            ]}
          >
            Comments ({totalCommentsNum})
          </Text>
        </View>
      </View>
    );
  };

  const renderSingleCommentRow = (
    item: any,
    isReply: boolean = false,
    parentId?: string,
  ) => {
    const isMyComment = item.accountId === accountId;
    const isLiked = accountId ? item.likes?.includes(accountId) : false;
    const likesCount = item.likes?.length || 0;
    const commentAuthorName = getDisplayAuthorName(item, "?");

    const imgSource = item.attachedImage || item.image;

    return (
      <View
        key={item.localId}
        style={[
          styles.commentContainer,
          !isReply && isDarkMode && darkStyles.borderTopDark,
          isMyComment && !isReply && styles.myCommentHighlight,
          isMyComment &&
            !isReply &&
            isDarkMode &&
            darkStyles.myCommentHighlightDark,
          isReply && styles.replyContainer,
        ]}
      >
        <View
          style={[
            styles.avatarPlaceholder,
            isDarkMode && darkStyles.inputBg,
            {
              marginRight: 12,
              width: isReply ? 28 : 34,
              height: isReply ? 28 : 34,
              borderRadius: isReply ? 14 : 17,
            },
          ]}
        >
          <Text
            style={[
              styles.avatarInitial,
              isDarkMode && darkStyles.textMuted,
              { fontSize: isReply ? 11 : 13 },
            ]}
          >
            {commentAuthorName.charAt(0)}
          </Text>
        </View>
        <View style={styles.commentContent}>
          <View style={styles.commentHeader}>
            <Text
              style={[
                styles.authorName,
                isDarkMode && darkStyles.textLight,
                { fontSize: 13 },
              ]}
            >
              {commentAuthorName}{" "}
              {isMyComment && (
                <Text style={{ color: "#007BFF", fontWeight: "normal" }}>
                  {" "}
                  (You)
                </Text>
              )}
            </Text>
            <Text style={[styles.timeText, isDarkMode && darkStyles.textMuted]}>
              {item.createdAt
                ? new Date(item.createdAt).toLocaleDateString()
                : "Just now"}
            </Text>
          </View>
          <Text
            style={[styles.commentText, isDarkMode && darkStyles.textMuted]}
          >
            {item.text}
          </Text>

          {imgSource && (
            <TouchableOpacity
              onPress={() => {
                setViewerImage(imgSource);
                setIsImageViewerVisible(true);
              }}
              style={{ marginTop: 8 }}
            >
              <Image
                source={{ uri: imgSource }}
                style={styles.commentAttachedImage}
              />
            </TouchableOpacity>
          )}

          <View style={styles.commentInteractionRow}>
            <Pressable
              style={styles.commentActionBtn}
              onPress={() => handleLikeComment(item.localId, isReply, parentId)}
            >
              <Ionicons
                name={isLiked ? "heart" : "heart-outline"}
                size={14}
                color={isLiked ? "#DE4A5B" : isDarkMode ? "#64748B" : "#888"}
              />
              <Text
                style={[
                  styles.commentActionText,
                  isDarkMode && { color: "#64748B" },
                ]}
              >
                {likesCount}
              </Text>
            </Pressable>
            <Pressable
              style={styles.commentActionBtn}
              onPress={() => {
                setReplyingTo({
                  parentCommentId: isReply ? parentId! : item.localId,
                  replyToName: commentAuthorName,
                  replyToAccountId: item.accountId,
                });
                setTimeout(() => inputRef.current?.focus(), 100);
              }}
            >
              <Ionicons
                name="arrow-undo-outline"
                size={14}
                color={isDarkMode ? "#64748B" : "#888"}
              />
              <Text
                style={[
                  styles.commentActionText,
                  isDarkMode && { color: "#64748B" },
                ]}
              >
                Reply
              </Text>
            </Pressable>
            {isMyComment && (
              <Pressable
                style={styles.commentActionBtn}
                onPress={() =>
                  handleDeleteComment(item.localId, isReply, parentId)
                }
              >
                <Ionicons
                  name="trash-outline"
                  size={14}
                  color={isDarkMode ? "#64748B" : "#888"}
                />
                <Text
                  style={[
                    styles.commentActionText,
                    isDarkMode && { color: "#64748B" },
                  ]}
                >
                  Delete
                </Text>
              </Pressable>
            )}
            {!isMyComment && (
              <Pressable
                style={styles.commentActionBtn}
                onPress={() => handleOpenReport(item.localId)}
              >
                <Ionicons
                  name="flag-outline"
                  size={14}
                  color={isDarkMode ? "#64748B" : "#888"}
                />
                <Text
                  style={[
                    styles.commentActionText,
                    isDarkMode && { color: "#64748B" },
                  ]}
                >
                  Report
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderComment = ({ item }: { item: any }) => {
    const hasReplies = item.replies && item.replies.length > 0;
    const isExpanded = expandedReplies[item.localId];

    return (
      <View>
        {renderSingleCommentRow(item, false)}
        {hasReplies && !isExpanded && (
          <Pressable
            style={styles.viewRepliesBtn}
            onPress={() => toggleReplies(item.localId)}
          >
            <View style={styles.replyLine} />
            <Text style={styles.viewRepliesText}>
              View {item.replies.length}{" "}
              {item.replies.length === 1 ? "reply" : "replies"}
            </Text>
          </Pressable>
        )}
        {hasReplies && isExpanded && (
          <View>
            {item.replies.map((reply: any) =>
              renderSingleCommentRow(reply, true, item.localId),
            )}
            <Pressable
              style={[styles.viewRepliesBtn, { marginTop: 4 }]}
              onPress={() => toggleReplies(item.localId)}
            >
              <View style={styles.replyLine} />
              <Text style={styles.viewRepliesText}>Hide replies</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && darkStyles.container]}
    >
      <View
        style={[styles.header, isDarkMode && darkStyles.container]}
        onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
      >
        <Pressable
          style={[styles.iconButton, isDarkMode && darkStyles.cardBg]}
          onPress={safeBack}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={isDarkMode ? "#F8FAFC" : "#333"}
          />
        </Pressable>
        <Text style={[styles.headerTitle, isDarkMode && darkStyles.textLight]}>
          {params.source === "manage" ? "My Post" : "Post"}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}
      >
        {isLoading ? (
          <PostDetailSkeleton isDarkMode={isDarkMode} />
        ) : !post ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              padding: 20,
            }}
          >
            <Ionicons
              name="cloud-offline-outline"
              size={64}
              color={isDarkMode ? "#475569" : "#94A3B8"}
            />
            <Text
              style={{
                fontSize: 18,
                fontWeight: "bold",
                color: isDarkMode ? "#F8FAFC" : "#0F172A",
                marginTop: 16,
              }}
            >
              Failed to load post
            </Text>
            <Pressable
              style={{
                backgroundColor: "#007BFF",
                paddingHorizontal: 24,
                paddingVertical: 12,
                borderRadius: 24,
                marginTop: 20,
              }}
              onPress={initData}
            >
              <Text style={{ color: "#FFF", fontWeight: "bold", fontSize: 14 }}>
                Try Again
              </Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={comments}
            keyExtractor={(item) => String(item.localId)}
            ListHeaderComponent={renderHeader()}
            renderItem={renderComment}
            contentContainerStyle={{
              paddingBottom: isKeyboardVisible ? 380 : 120,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                colors={["#007BFF"]}
                tintColor="#007BFF"
              />
            }
            ListFooterComponent={
              post && comments.length > 0 ? (
                <View style={{ paddingVertical: 30, alignItems: "center" }}>
                  <Text
                    style={{
                      color: isDarkMode ? "#64748B" : "#94A3B8",
                      fontFamily: "Gabarito",
                      fontWeight: "bold",
                    }}
                  >
                    -- End of comments --
                  </Text>
                </View>
              ) : null
            }
            ListEmptyComponent={
              post ? (
                <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
                  <Text
                    style={[
                      {
                        color: isDarkMode ? "#64748B" : "#94A3B8",
                        fontSize: 14,
                      },
                    ]}
                  >
                    No comments yet. Be the first to comment!
                  </Text>
                </View>
              ) : null
            }
          />
        )}

        {post && (
          <Animated.View
            style={{
              backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
              paddingBottom: isKeyboardVisible ? 0 : 95,
              transform: [
                {
                  translateY:
                    Platform.OS === "android"
                      ? Animated.multiply(androidKeyboardHeight, -1)
                      : 0,
                },
              ],
            }}
          >
            {replyingTo && (
              <View
                style={[
                  styles.replyBanner,
                  isDarkMode && darkStyles.replyBannerDark,
                ]}
              >
                <Text style={styles.replyBannerText}>
                  Replying to{" "}
                  <Text style={{ fontWeight: "bold" }}>
                    {replyingTo.replyToName}
                  </Text>
                </Text>
                <TouchableOpacity onPress={() => setReplyingTo(null)}>
                  <Ionicons name="close-circle" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>
            )}

            {attachedImageUri && (
              <View
                style={[
                  styles.imagePreviewContainer,
                  isDarkMode && darkStyles.cardBg,
                ]}
              >
                <View style={styles.imagePreviewBox}>
                  <Image
                    source={{ uri: attachedImageUri }}
                    style={styles.imagePreview}
                  />
                  <TouchableOpacity
                    style={styles.removeImageBtn}
                    onPress={() => {
                      setAttachedImageUri(null);
                      setAttachedImageBase64(null);
                    }}
                  >
                    <Ionicons name="close-circle" size={24} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View
              style={[
                styles.inputContainer,
                isDarkMode && darkStyles.cardBg,
                replyingTo && { borderTopWidth: 0 },
              ]}
            >
              <View style={styles.attachButtonsContainer}>
                <TouchableOpacity
                  onPress={takeCommentPhoto}
                  style={styles.attachBtn}
                >
                  <Ionicons
                    name="camera-outline"
                    size={24}
                    color={isDarkMode ? "#94A3B8" : "#64748B"}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={pickCommentImage}
                  style={styles.attachBtn}
                >
                  <Ionicons
                    name="image-outline"
                    size={24}
                    color={isDarkMode ? "#94A3B8" : "#64748B"}
                  />
                </TouchableOpacity>
              </View>

              <View style={{ flex: 1, marginHorizontal: 8 }}>
                <TextInput
                  ref={inputRef}
                  style={[styles.textInput, isDarkMode && darkStyles.inputBg]}
                  placeholder={
                    replyingTo ? "Write a reply..." : "Write a comment..."
                  }
                  placeholderTextColor={isDarkMode ? "#64748B" : "#94A3B8"}
                  value={newComment}
                  onChangeText={setNewComment}
                  multiline
                  scrollEnabled={true}
                  maxLength={500}
                />
                <Text
                  style={{
                    fontSize: 10,
                    color: isDarkMode ? "#64748B" : "#94A3B8",
                    alignSelf: "flex-end",
                    marginTop: 4,
                  }}
                >
                  {newComment.length}/500
                </Text>
              </View>
              <Pressable
                style={[
                  styles.sendButton,
                  ((!newComment.trim() && !attachedImageBase64) ||
                    isPostingComment) &&
                    styles.sendButtonDisabled,
                ]}
                onPress={handleSendComment}
                disabled={
                  (!newComment.trim() && !attachedImageBase64) ||
                  isPostingComment
                }
              >
                <Ionicons name="send" size={18} color="#FFF" />
              </Pressable>
            </View>
          </Animated.View>
        )}
      </KeyboardAvoidingView>

      <Modal
        visible={isImageViewerVisible}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.fullScreenImageContainer}>
          <TouchableOpacity
            style={styles.closeImageBtn}
            onPress={() => {
              setIsImageViewerVisible(false);
              setViewerImage(null);
            }}
          >
            <Ionicons name="close" size={32} color="white" />
          </TouchableOpacity>
          {viewerImage ? (
            <Image
              source={{ uri: viewerImage }}
              style={styles.fullScreenImage}
            />
          ) : post?.images && post.images.length > 0 ? (
            <Image
              source={{ uri: post.images[currentImageIndex] }}
              style={styles.fullScreenImage}
            />
          ) : null}
        </View>
      </Modal>

      <LoadingDots
        visible={isPostingComment}
        label={replyingTo ? "Posting reply..." : "Posting comment..."}
        onCancel={() => {
          abortControllerRef.current?.abort();
          setIsPostingComment(false);
        }}
      />
      <LoadingDots
        visible={isReportingComment}
        label="Submitting report..."
        onCancel={() => setIsReportingComment(false)}
      />
      <LoadingDots
        visible={isDeletingComment}
        label="Deleting Comment..."
        onCancel={() => setIsDeletingComment(false)}
      />
      <LoadingDots
        visible={isDeletingPost}
        label="Deleting post..."
        onCancel={() => setIsDeletingPost(false)}
      />

      <CommunityOfflineCommentQueueModal
        visible={showOfflineCommentModal}
        onClose={() => setShowOfflineCommentModal(false)}
      />
      <OfflineModeAccount
        visible={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
      />

      <CommunityReportCommentModal
        visible={reportModalVisible}
        onClose={() => setReportModalVisible(false)}
        onSubmit={handleSubmitReport}
      />
      <CommunityReportSuccess
        visible={successModalVisible}
        onClose={() => setSuccessModalVisible(false)}
      />

      <AlreadyReportedComment
        visible={alreadyReportedVisible}
        onClose={() => setAlreadyReportedVisible(false)}
      />

      <CommunityDeleteMyPost
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
      />

      <CommunityDeleteCommentModal
        visible={!!deleteCommentPayload}
        onClose={() => setDeleteCommentPayload(null)}
        onConfirm={executeDeleteComment}
      />
      <CameraPermission
        visible={showCameraPermission}
        onRequestPermission={async () => {
          setShowCameraPermission(false);
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status === "granted") {
            launchCommentCamera();
          } else {
            setShowFileStoragePermission(true);
          }
        }}
        onClose={() => {
          setShowCameraPermission(false);
          setShowFileStoragePermission(true);
        }}
      />

      <FileStoragePermission
        visible={showFileStoragePermission}
        onAllow={async () => {
          setShowFileStoragePermission(false);
          await AsyncStorage.setItem("fileStoragePermissionAsked", "true");
          launchCommentGallery();
        }}
        onDeny={async () => {
          setShowFileStoragePermission(false);
          await AsyncStorage.setItem("fileStoragePermissionAsked", "false");
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F4F6F8" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 15,
    paddingTop: 50,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#111" },
  postDetailsContainer: {
    backgroundColor: "transparent",
    paddingTop: 10,
    marginBottom: 10,
  },
  modernCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },
  avatarPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarInitial: { fontSize: 16, fontWeight: "bold", color: "#64748B" },
  authorName: { fontSize: 15, fontWeight: "bold", color: "#1E293B" },
  timeText: { fontSize: 12, color: "#94A3B8", marginTop: 2 },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF0F1",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    flexShrink: 1,
    maxWidth: "45%",
  },
  locationPillText: {
    fontSize: 11,
    color: "#DE4A5B",
    fontWeight: "bold",
    marginLeft: 4,
    flexShrink: 1,
  },
  modernTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: "#475569",
    marginBottom: 15,
  },
  imageGrid: { marginBottom: 15, position: "relative" },
  postImage: {
    width: "100%",
    height: 300,
    backgroundColor: "#E2E8F0",
    resizeMode: "cover",
  },
  modernInteractionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 15,
    marginBottom: 20,
  },
  softButtonRow: { flexDirection: "row" },
  softButtonRed: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF0F1",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 12,
  },
  softButtonTextRed: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#DE4A5B",
    marginLeft: 6,
  },
  softButtonBlue: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F7FF",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  softButtonTextBlue: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#007BFF",
    marginLeft: 6,
  },
  commentsSectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 15,
  },
  commentContainer: {
    flexDirection: "row",
    marginBottom: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  replyContainer: {
    borderTopWidth: 0,
    paddingTop: 4,
    paddingLeft: 60,
    marginBottom: 8,
  },
  viewRepliesBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 60,
    marginBottom: 12,
  },
  replyLine: {
    width: 24,
    height: 1,
    backgroundColor: "#94A3B8",
    marginRight: 8,
  },
  viewRepliesText: { fontSize: 13, color: "#64748B", fontWeight: "600" },
  replyBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  replyBannerText: { fontSize: 13, color: "#475569" },
  myCommentHighlight: {
    backgroundColor: "rgba(0, 123, 255, 0.05)",
    borderTopWidth: 0,
  },
  commentContent: { flex: 1, backgroundColor: "transparent" },
  commentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  commentText: { fontSize: 14, color: "#334155", lineHeight: 20 },
  commentAttachedImage: {
    width: 140,
    height: 140,
    borderRadius: 12,
    marginTop: 8,
    backgroundColor: "#E2E8F0",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  attachButtonsContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  attachBtn: { padding: 6, justifyContent: "center", alignItems: "center" },
  textInput: {
    backgroundColor: "#F8FAFC",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    lineHeight: 20,
    maxHeight: 100,
    minHeight: 40,
    fontSize: 14,
    color: "#0F172A",
  },
  sendButton: {
    backgroundColor: "#007BFF",
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 22,
    marginLeft: 4,
  },
  sendButtonDisabled: { backgroundColor: "#94A3B8" },
  manageActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    gap: 6,
  },
  editActionBtn: { backgroundColor: "#EFF6FF" },
  editActionText: { fontSize: 13, fontWeight: "bold", color: "#3B82F6" },
  deleteActionBtn: { backgroundColor: "#FEF2F2" },
  deleteActionText: { fontSize: 13, fontWeight: "bold", color: "#EF4444" },
  commentInteractionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 16,
  },
  commentActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 4,
  },
  commentActionText: { fontSize: 12, color: "#64748B", fontWeight: "500" },
  imagePreviewContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  imagePreviewBox: { width: 80, height: 80, position: "relative" },
  imagePreview: { width: "100%", height: "100%", borderRadius: 12 },
  removeImageBtn: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: "white",
    borderRadius: 12,
  },
  imageNavButtonLeft: {
    position: "absolute",
    left: 10,
    top: "50%",
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  imageNavButtonRight: {
    position: "absolute",
    right: 10,
    top: "50%",
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  paginationDotsContainer: {
    position: "absolute",
    bottom: 15,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
    marginHorizontal: 4,
  },
  paginationDotActive: {
    backgroundColor: "#FFF",
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  fullScreenImageContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)",
    justifyContent: "center",
  },
  closeImageBtn: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  fullScreenImage: { width: "100%", height: "100%", resizeMode: "contain" },
});

const darkStyles = StyleSheet.create({
  container: { backgroundColor: "#0B1120" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  cardBg: { backgroundColor: "#1E293B", borderColor: "#334155" },
  inputBg: { backgroundColor: "#0F172A", color: "#F8FAFC" },
  darkAccentWrapper: { backgroundColor: "#2A161A" },
  darkBlueWrapper: { backgroundColor: "#172554" },
  borderTopDark: { borderTopColor: "#334155", borderBottomColor: "#334155" },
  myCommentHighlightDark: { backgroundColor: "rgba(0, 123, 255, 0.15)" },
  replyBannerDark: { backgroundColor: "#0F172A", borderTopColor: "#334155" },
});
