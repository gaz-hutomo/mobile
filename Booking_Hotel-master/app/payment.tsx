import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, formatCurrency } from '../src/api/client';
import { globalStore } from '../src/store';
import { PAYMENT_METHODS } from '../src/constants/theme';

export default function PaymentScreen() {
  const params = useLocalSearchParams();
  const {
    roomId, hotelId, hotelName, roomName, checkIn, checkOut,
    guestName, guestEmail, guestPhone, totalPrice, roomCount,
  } = params;

  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState('GoPay');

  const numPrice = Number(Array.isArray(totalPrice) ? totalPrice[0] : totalPrice) || 0;
  const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

  const handlePayment = async () => {
    if (!globalStore.userId) {
      Alert.alert('Login Required', 'Please login to continue booking.');
      router.replace('/login');
      return;
    }
    if (!selectedMethod) {
      Alert.alert('Payment Method', 'Please select a payment method.');
      return;
    }

    setLoading(true);
    try {
      const bookingData = {
        user_id: globalStore.userId,
        hotel_id: Number(str(hotelId as string)),
        room_id: Number(str(roomId as string)),
        check_in: str(checkIn as string) || new Date().toISOString().split('T')[0],
        check_out: str(checkOut as string) || new Date(Date.now() + 86400000).toISOString().split('T')[0],
        total_price: numPrice,
        room_count: Number(str(roomCount as string)) || 1,
        guest_name: str(guestName as string),
        guest_email: str(guestEmail as string),
        guest_phone: str(guestPhone as string),
      };

      const bookingRes = await api.addBooking(bookingData);

      if (bookingRes.success) {
        await new Promise((r) => setTimeout(r, 1500));

        const payRes = await api.createPayment({
          booking_id: bookingRes.booking_id,
          method: selectedMethod,
          amount: numPrice,
        });

        if (payRes.success) {
          setLoading(false);
          router.replace({
            pathname: '/ticket',
            params: {
              bookingId: String(bookingRes.booking_id),
              hotelName: str(hotelName as string),
              guestName: str(guestName as string),
              checkIn: str(checkIn as string),
              checkOut: str(checkOut as string),
              totalPrice: String(numPrice),
              paymentMethod: selectedMethod,
            },
          });
        }
      }
    } catch (error: any) {
      setLoading(false);
      Alert.alert('Payment Failed', error.message || 'Room might not be available.');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#43a08d" />
        <Text style={styles.loadingText}>Memproses Pembayaran...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={18} color="#43a08d" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pembayaran</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total Pembayaran</Text>
          <Text style={styles.totalValue}>{formatCurrency(numPrice)}</Text>
          <Text style={styles.orderId}>{roomName ? String(roomName) : ''}</Text>
        </View>

        <Text style={styles.sectionTitle}>Pilih Metode Pembayaran</Text>

        <View style={styles.methodsContainer}>
          {PAYMENT_METHODS.map((method) => {
            const isSelected = selectedMethod === method.id;
            return (
              <TouchableOpacity
                key={method.id}
                style={[styles.methodCard, isSelected && styles.methodCardSelected]}
                onPress={() => setSelectedMethod(method.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.methodIconBox, isSelected && styles.methodIconBoxSelected]}>
                  <Ionicons name={`${method.icon}-outline` as any} size={20} color={isSelected ? '#fff' : '#888'} />
                </View>
                <View style={styles.methodTexts}>
                  <Text style={[styles.methodName, isSelected && styles.methodNameSelected]}>{method.name}</Text>
                  <Text style={styles.methodSub}>{method.sub}</Text>
                </View>
                <Ionicons
                  name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                  size={24}
                  color={isSelected ? '#43a08d' : '#ddd'}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.payBtn} onPress={handlePayment}>
          <Ionicons name="shield-checkmark-outline" size={18} color="#fff" />
          <Text style={styles.payBtnText}>Bayar Sekarang {formatCurrency(numPrice)}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fbfc' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  loadingText: { fontSize: 16, fontWeight: 'bold', color: '#111', marginTop: 20 },
  header: { paddingTop: 50, paddingHorizontal: 25, paddingBottom: 20, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#e8f4f1', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111' },
  content: { padding: 20, paddingBottom: 120 },
  totalCard: { backgroundColor: '#43a08d', borderRadius: 24, padding: 30, alignItems: 'center', marginBottom: 25 },
  totalLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '600', marginBottom: 5 },
  totalValue: { color: '#fff', fontSize: 36, fontWeight: '900', marginBottom: 10 },
  orderId: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#111', marginBottom: 15 },
  methodsContainer: { backgroundColor: '#fff', borderRadius: 20, padding: 15 },
  methodCard: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 16, borderWidth: 1, borderColor: '#eaeaea', marginBottom: 10 },
  methodCardSelected: { borderColor: '#43a08d', backgroundColor: '#e8f4f1' },
  methodIconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  methodIconBoxSelected: { backgroundColor: '#43a08d' },
  methodTexts: { flex: 1 },
  methodName: { fontSize: 14, fontWeight: '600', color: '#111', marginBottom: 2 },
  methodNameSelected: { color: '#43a08d' },
  methodSub: { fontSize: 11, color: '#888' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', paddingHorizontal: 25, paddingTop: 20, paddingBottom: 35, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  payBtn: { backgroundColor: '#43a08d', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: 55, borderRadius: 30 },
  payBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
});
