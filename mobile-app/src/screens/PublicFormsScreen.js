import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import axiosInstance from '../config/api';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import EmptyState from '../components/EmptyState';
import { palette, spacing, typography } from '../theme';

const PublicFormsScreen = () => {
  const [type, setType] = useState('location');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      Toast.show({ type: 'error', text1: 'Thiếu thông tin', text2: 'Vui lòng nhập tiêu đề và mô tả' });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        type,
        data: {
          title: title.trim(),
          description: description.trim(),
          address: address.trim(),
        },
        contact: {
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
        },
      };
      const res = await axiosInstance.post('/api/forms', payload);
      if (res.data) {
        Toast.show({ type: 'success', text1: 'Đã gửi', text2: 'Cảm ơn bạn đã gửi yêu cầu!' });
        setTitle('');
        setDescription('');
        setAddress('');
        setContactName('');
        setContactEmail('');
        setContactPhone('');
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gửi thất bại';
      Toast.show({ type: 'error', text1: 'Lỗi', text2: msg });
    } finally {
      setLoading(false);
    }
  };

  const formTypes = [
    { key: 'location', label: 'Địa điểm' },
    { key: 'voucher', label: 'Voucher' },
    { key: 'news', label: 'Tin tức' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <SectionHeader title="Gửi yêu cầu" subtitle="Địa điểm / Voucher / Tin tức" />

      <SurfaceCard style={styles.card}>
        <Text style={styles.label}>Chọn loại yêu cầu</Text>
        <View style={styles.typeRow}>
          {formTypes.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.typeBtn, type === t.key && styles.typeBtnActive]}
              onPress={() => setType(t.key)}
            >
              <Text style={[styles.typeText, type === t.key && styles.typeTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Tiêu đề</Text>
        <TextInput style={styles.input} placeholder="Nhập tiêu đề" value={title} onChangeText={setTitle} />

        <Text style={styles.label}>Mô tả</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          multiline
          numberOfLines={4}
          placeholder="Mô tả chi tiết"
          value={description}
          onChangeText={setDescription}
        />

        <Text style={styles.label}>Địa chỉ (nếu có)</Text>
        <TextInput style={styles.input} placeholder="Địa chỉ / vị trí" value={address} onChangeText={setAddress} />

        <Text style={styles.label}>Thông tin liên hệ</Text>
        <TextInput style={styles.input} placeholder="Họ tên" value={contactName} onChangeText={setContactName} />
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={contactEmail}
          onChangeText={setContactEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Số điện thoại"
          value={contactPhone}
          onChangeText={setContactPhone}
          keyboardType="phone-pad"
        />

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Gửi yêu cầu</Text>}
        </TouchableOpacity>
      </SurfaceCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  card: { marginBottom: spacing.lg },
  label: { ...typography.caption, fontWeight: '700', marginTop: spacing.sm, marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 10,
    padding: spacing.md,
    backgroundColor: palette.surface,
  },
  textarea: { minHeight: 100, textAlignVertical: 'top' },
  typeRow: { flexDirection: 'row', gap: spacing.sm },
  typeBtn: {
    flex: 1,
    padding: spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    backgroundColor: palette.surface,
  },
  typeBtnActive: { backgroundColor: palette.primary, borderColor: palette.primary },
  typeText: { ...typography.body, color: palette.subtext },
  typeTextActive: { color: '#fff', fontWeight: '700' },
  button: { marginTop: spacing.md, backgroundColor: palette.primary, padding: spacing.md, borderRadius: 10, alignItems: 'center' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '700' },
});

export default PublicFormsScreen;
