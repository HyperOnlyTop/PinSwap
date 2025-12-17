import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import axiosInstance from '../config/api';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import EmptyState from '../components/EmptyState';
import SkeletonBlock from '../components/SkeletonBlock';
import { palette, spacing, typography } from '../theme';

const NewsScreen = ({ navigation }) => {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadNews();
  }, []);

  const loadNews = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/api/news');
      if (response.data) {
        setNews(Array.isArray(response.data) ? response.data : response.data.items || []);
      }
    } catch (error) {
      console.error('Load news error:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNews();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: spacing.lg }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <SectionHeader title="Tin tức" subtitle="Cập nhật hoạt động và ưu đãi" />

      {news.length === 0 ? (
        <EmptyState icon="newspaper-outline" title="Chưa có tin tức" />
      ) : (
        news.map((item) => (
          <SurfaceCard
            key={item._id || item.id}
            style={styles.card}
          >
            {item.image ? (
              <Image source={{ uri: item.image }} style={styles.image} />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="image" size={32} color={palette.subtext} />
              </View>
            )}
            <View style={styles.cardBody}>
              <Text style={styles.titleText}>{item.title}</Text>
              <Text style={styles.summary} numberOfLines={2}>
                {item.summary || item.content || ''}
              </Text>
              <View style={styles.footer}>
                <Ionicons name="calendar-outline" size={14} color={palette.subtext} />
                <Text style={styles.date}>
                  {(() => {
                    const raw = item.createdAt || item.date || item.created_at || item.publishedAt;
                    const dt = new Date(raw);
                    return isNaN(dt.getTime()) ? '' : format(dt, 'dd/MM/yyyy');
                  })()}
                </Text>
                <TouchableOpacity onPress={() => navigation.navigate('NewsDetail', { newsId: item._id || item.id })}>
                  <Text style={styles.link}>Đọc tiếp</Text>
                </TouchableOpacity>
              </View>
            </View>
          </SurfaceCard>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { marginBottom: spacing.md, padding: 0, overflow: 'hidden' },
  image: { width: '100%', height: 180, borderTopLeftRadius: 12, borderTopRightRadius: 12, resizeMode: 'cover' },
  imagePlaceholder: {
    width: '100%',
    height: 180,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { padding: spacing.md },
  titleText: { ...typography.body, fontWeight: '700', fontSize: 18 },
  summary: { ...typography.caption, marginTop: spacing.xs, color: palette.subtext },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.sm },
  date: { ...typography.caption },
  link: { color: palette.primary, fontWeight: '700' },
});

export default NewsScreen;
