import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import axiosInstance from '../config/api';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import SurfaceCard from '../components/SurfaceCard';
import EmptyState from '../components/EmptyState';
import { palette, spacing, typography } from '../theme';

const NewsDetailScreen = ({ route }) => {
  const { newsId } = route.params;
  const [news, setNews] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNewsDetail();
  }, []);

  const loadNewsDetail = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get(`/api/news/${newsId}`);
      if (response.data) {
        setNews(response.data);
      }
    } catch (error) {
      console.error('Load news detail error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  if (!news) {
    return <EmptyState title="Không tìm thấy tin tức" />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <SurfaceCard style={{ padding: 0, overflow: 'hidden' }}>
        {news.image ? (
          <Image source={{ uri: news.image }} style={styles.image} />
        ) : null}
        <View style={styles.content}>
          <Text style={styles.title}>{news.title}</Text>
          <View style={styles.meta}>
            <Ionicons name="calendar-outline" size={16} color={palette.subtext} />
            <Text style={styles.date}>
              {format(new Date(news.createdAt || news.date), 'dd/MM/yyyy HH:mm')}
            </Text>
          </View>
          <Text style={styles.body}>{news.content || news.body || ''}</Text>
        </View>
      </SurfaceCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: 220, resizeMode: 'cover' },
  content: { padding: spacing.lg },
  title: { ...typography.title, marginBottom: spacing.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.md },
  date: { ...typography.caption },
  body: { ...typography.body, lineHeight: 22 },
});

export default NewsDetailScreen;
