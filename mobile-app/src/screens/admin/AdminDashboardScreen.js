import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import SurfaceCard from '../../components/SurfaceCard';
import SectionHeader from '../../components/SectionHeader';
import { palette, spacing, typography } from '../../theme';

const AdminDashboardScreen = ({ navigation }) => {
  const { logout } = useAuth();
  const adminFeatures = [
    {
      title: 'Quản lý người dùng',
      icon: 'people-outline',
      color: '#17a2b8',
      onPress: () => navigation.navigate('AdminForms'), // placeholder to route somewhere
    },
    {
      title: 'Quản lý voucher',
      icon: 'gift-outline',
      color: '#ffc107',
      onPress: () => navigation.navigate('Vouchers'),
    },
    {
      title: 'Quản lý doanh nghiệp',
      icon: 'business-outline',
      color: '#28a745',
      onPress: () => navigation.navigate('BusinessDashboard'),
    },
    {
      title: 'Duyệt thu gom',
      icon: 'checkmark-circle-outline',
      color: '#dc3545',
      onPress: () => navigation.navigate('CollectionHistory'),
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <SurfaceCard style={styles.header}>
        <Text style={styles.title}>Admin Dashboard</Text>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={18} color="#dc3545" />
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </TouchableOpacity>
      </SurfaceCard>

      <SectionHeader title="Tính năng" />
      <View style={styles.features}>
        {adminFeatures.map((feature, index) => (
          <SurfaceCard key={index} style={styles.featureCard} onPress={feature.onPress}>
            <Ionicons name={feature.icon} size={32} color={feature.color} />
            <Text style={styles.featureTitle}>{feature.title}</Text>
          </SurfaceCard>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  title: { ...typography.title },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#fff0f0', borderRadius: 12 },
  logoutText: { color: '#dc3545', fontWeight: '700' },
  features: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  featureCard: { width: '48%', alignItems: 'center', paddingVertical: spacing.lg },
  featureTitle: { marginTop: 10, ...typography.body, textAlign: 'center' },
});

export default AdminDashboardScreen;
