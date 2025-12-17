import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import axiosInstance from '../config/api';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import EmptyState from '../components/EmptyState';
import { palette, spacing, typography } from '../theme';

const FeedbackScreen = () => {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [feedbacks, setFeedbacks] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadMyFeedback();
  }, []);

  const loadMyFeedback = async () => {
    try {
      setListLoading(true);
      const res = await axiosInstance.get('/api/feedback/me');
      const data = Array.isArray(res.data) ? res.data : res.data.items || [];
      setFeedbacks(data);
    } catch (err) {
      console.warn('load feedback error', err.response?.data || err.message);
    } finally {
      setListLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMyFeedback();
    setRefreshing(false);
  };

  const handleSubmit = async () => {
    if (!message.trim()) {
      Toast.show({ type: 'error', text1: 'Lỗi', text2: 'Vui lòng nhập nội dung phản hồi' });
      return;
    }
    setLoading(true);
    try {
      await axiosInstance.post('/api/feedback', { message: message.trim() });
      Toast.show({ type: 'success', text1: 'Đã gửi', text2: 'Cảm ơn bạn đã phản hồi!' });
      setMessage('');
      loadMyFeedback();
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || err.message || 'Gửi thất bại';
      Toast.show({ type: 'error', text1: 'Lỗi', text2: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: spacing.lg }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <SectionHeader title="Phản hồi" subtitle="Góp ý để cải thiện trải nghiệm" />

      <SurfaceCard style={styles.card}>
        <Text style={styles.label}>Nội dung</Text>
        <TextInput
          style={styles.textarea}
          multiline
          numberOfLines={5}
          value={message}
          onChangeText={setMessage}
          placeholder="Nhập phản hồi của bạn..."
        />
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Gửi phản hồi</Text>}
        </TouchableOpacity>
      </SurfaceCard>

      <SectionHeader title="Phản hồi của bạn" />

      {listLoading ? (
        <View style={styles.loadingBox}><ActivityIndicator size="small" color={palette.primary} /></View>
      ) : feedbacks.length === 0 ? (
        <EmptyState icon="chatbubbles-outline" title="Chưa có phản hồi" />
      ) : (
        feedbacks.map((fb) => (
          <SurfaceCard key={fb._id} style={styles.feedbackItem}>
            <Text style={styles.feedbackMessage}>{fb.message}</Text>
            <Text style={styles.feedbackDate}>{new Date(fb.createdAt).toLocaleString()}</Text>
          </SurfaceCard>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  card: { marginBottom: spacing.md },
  label: { ...typography.caption, fontWeight: '700', marginBottom: spacing.xs },
  textarea: {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 10,
    padding: spacing.md,
    minHeight: 120,
    textAlignVertical: 'top',
    backgroundColor: palette.surface,
  },
  button: { marginTop: spacing.md, backgroundColor: palette.primary, padding: spacing.md, borderRadius: 10, alignItems: 'center' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '700' },
  loadingBox: { padding: spacing.md, alignItems: 'center' },
  feedbackItem: { marginBottom: spacing.sm },
  feedbackMessage: { ...typography.body },
  feedbackDate: { ...typography.caption, marginTop: 4 },
});

export default FeedbackScreen;
