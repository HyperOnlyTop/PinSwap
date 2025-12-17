import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import axiosInstance from '../../config/api';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import SurfaceCard from '../../components/SurfaceCard';
import SectionHeader from '../../components/SectionHeader';
import EmptyState from '../../components/EmptyState';
import Badge from '../../components/Badge';
import { palette, spacing, typography } from '../../theme';

const statusColors = {
  pending: '#ffc107',
  reviewed: '#28a745',
  rejected: '#dc3545',
};

const AdminFormsScreen = () => {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadForms();
  }, []);

  const loadForms = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get('/api/forms');
      const items = res.data?.items || [];
      setForms(items);
    } catch (err) {
      console.warn('load forms error', err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await axiosInstance.patch(`/api/forms/${id}`, { status });
      Toast.show({ type: 'success', text1: 'Đã cập nhật' });
      loadForms();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Cập nhật thất bại';
      Toast.show({ type: 'error', text1: 'Lỗi', text2: msg });
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <SectionHeader title="Form công khai" subtitle="Duyệt yêu cầu từ người dùng" />

      {forms.length === 0 ? (
        <EmptyState icon="mail-open-outline" title="Chưa có yêu cầu" />
      ) : (
        forms.map((f) => (
          <SurfaceCard key={f._id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View>
                <Badge label={f.type || 'khác'} />
                <Text style={styles.titleText}>{f.data?.title}</Text>
              </View>
              <View style={[styles.status, { backgroundColor: statusColors[f.status] || '#ccc' }]}>
                <Text style={styles.statusText}>{f.status || 'pending'}</Text>
              </View>
            </View>
            {f.data?.description ? <Text style={styles.desc}>{f.data.description}</Text> : null}
            {f.contact?.name || f.contact?.email || f.contact?.phone ? (
              <View style={styles.contactBox}>
                <Text style={styles.contactLabel}>Liên hệ:</Text>
                <Text style={styles.contactText}>{f.contact?.name}</Text>
                <Text style={styles.contactText}>{f.contact?.email}</Text>
                <Text style={styles.contactText}>{f.contact?.phone}</Text>
              </View>
            ) : null}
            <View style={styles.actions}>
              <TouchableOpacity style={styles.btn} onPress={() => updateStatus(f._id, 'reviewed')}>
                <Text style={styles.btnText}>Duyệt</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.rejectBtn]} onPress={() => updateStatus(f._id, 'rejected')}>
                <Text style={styles.btnText}>Từ chối</Text>
              </TouchableOpacity>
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
  card: { marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleText: { ...typography.body, fontWeight: '700', marginTop: spacing.xs },
  desc: { marginTop: spacing.xs, ...typography.body, color: palette.subtext },
  contactBox: { marginTop: spacing.sm, padding: spacing.sm, backgroundColor: palette.surface, borderRadius: 10 },
  contactLabel: { ...typography.caption, fontWeight: '700', marginBottom: 4 },
  contactText: { ...typography.caption },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  btn: { flex: 1, backgroundColor: palette.primary, padding: spacing.md, borderRadius: 10, alignItems: 'center' },
  rejectBtn: { backgroundColor: '#dc3545' },
  btnText: { color: '#fff', fontWeight: '700' },
  status: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  statusText: { color: '#fff', fontWeight: '700', textTransform: 'capitalize' },
});

export default AdminFormsScreen;
