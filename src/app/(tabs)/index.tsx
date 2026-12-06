
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const categories = [
  { id: '1', name: 'Food', icon: '🍔' },
  { id: '2', name: 'Fashion', icon: '👕' },
  { id: '3', name: 'Technology', icon: '💻' },
  { id: '4', name: 'Beauty', icon: '💄' },
  { id: '5', name: 'Services', icon: '🛠️' },
  { id: '6', name: 'Other', icon: '📦' },
];

const businesses = [
  {
    id: '1',
    name: 'Green Leaf Restaurant',
    category: 'Food & Beverage',
    location: 'Panadura',
    rating: '4.8',
    image:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600',
  },
  {
    id: '2',
    name: 'Urban Fashion',
    category: 'Clothing',
    location: 'Colombo',
    rating: '4.9',
    image:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600',
  },
];

const products = [
  {
    id: '1',
    name: 'Classic Sneakers',
    price: 'Rs. 4,500',
    business: 'Urban Fashion',
    image:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',
  },
  {
    id: '2',
    name: 'Wireless Headphones',
    price: 'Rs. 8,900',
    business: 'Tech Store',
    image:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
  },
];

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>
              Biz<Text style={styles.logoHighlight}>Share</Text>
            </Text>
            <Text style={styles.tagline}>Create. Share. Discover.</Text>
          </View>

          <TouchableOpacity style={styles.notificationButton}>
            <Text style={styles.notificationIcon}>♧</Text>
            <View style={styles.notificationDot} />
          </TouchableOpacity>
        </View>

        {/* Welcome */}
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeTitle}>Discover something</Text>
          <Text style={styles.welcomeTitle}>
            <Text style={styles.greenText}>great today.</Text>
          </Text>
          <Text style={styles.welcomeSubtitle}>
            Explore businesses and products around you.
          </Text>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            placeholder="Search businesses, products..."
            placeholderTextColor="#999999"
            style={styles.searchInput}
          />
          <TouchableOpacity style={styles.filterButton}>
            <Text style={styles.filterIcon}>☷</Text>
          </TouchableOpacity>
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Categories</Text>
            <TouchableOpacity>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={styles.categoryItem}
              >
                <View style={styles.categoryIconContainer}>
                  <Text style={styles.categoryIcon}>{category.icon}</Text>
                </View>
                <Text style={styles.categoryName}>{category.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Featured Businesses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Featured businesses</Text>
              <Text style={styles.sectionSubtitle}>
                Businesses worth discovering
              </Text>
            </View>
            <TouchableOpacity>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {businesses.map((business) => (
              <TouchableOpacity
                key={business.id}
                style={styles.businessCard}
              >
                <Image
                  source={{ uri: business.image }}
                  style={styles.businessImage}
                />

                <View style={styles.businessDetails}>
                  <View style={styles.businessNameRow}>
                    <Text style={styles.businessName}>
                      {business.name}
                    </Text>
                    <Text style={styles.rating}>★ {business.rating}</Text>
                  </View>

                  <Text style={styles.businessCategory}>
                    {business.category}
                  </Text>
                  <Text style={styles.businessLocation}>
                    📍 {business.location}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Popular Products */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Popular products</Text>
              <Text style={styles.sectionSubtitle}>
                Products people are exploring
              </Text>
            </View>
            <TouchableOpacity>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.productGrid}>
            {products.map((product) => (
              <TouchableOpacity
                key={product.id}
                style={styles.productCard}
              >
                <Image
                  source={{ uri: product.image }}
                  style={styles.productImage}
                />

                <TouchableOpacity style={styles.favoriteButton}>
                  <Text style={styles.favoriteIcon}>♡</Text>
                </TouchableOpacity>

                <View style={styles.productDetails}>
                  <Text style={styles.productName}>{product.name}</Text>
                  <Text style={styles.productBusiness}>
                    {product.business}
                  </Text>
                  <Text style={styles.productPrice}>{product.price}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: 27,
    fontWeight: '800',
    color: '#172B24',
  },
  logoHighlight: {
    color: '#159B62',
  },
  tagline: {
    fontSize: 11,
    color: '#888888',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  notificationButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#F1F7F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationIcon: {
    fontSize: 24,
    color: '#173D2C',
  },
  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E85D5D',
  },
  welcomeSection: {
    paddingHorizontal: 20,
    marginTop: 8,
  },
  welcomeTitle: {
    fontSize: 27,
    fontWeight: '800',
    color: '#172B24',
  },
  greenText: {
    color: '#159B62',
  },
  welcomeSubtitle: {
    color: '#888888',
    fontSize: 13,
    marginTop: 9,
  },
  searchContainer: {
    marginHorizontal: 20,
    marginTop: 23,
    height: 54,
    backgroundColor: '#F5F7F5',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  searchIcon: {
    fontSize: 27,
    color: '#777777',
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#172B24',
  },
  filterButton: {
    width: 37,
    height: 37,
    borderRadius: 11,
    backgroundColor: '#159B62',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterIcon: {
    color: '#FFFFFF',
    fontSize: 22,
  },
  section: {
    marginTop: 29,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#172B24',
  },
  sectionSubtitle: {
    color: '#999999',
    fontSize: 11,
    marginTop: 4,
  },
  seeAll: {
    color: '#159B62',
    fontSize: 12,
    fontWeight: '600',
  },
  categoryItem: {
    alignItems: 'center',
    marginLeft: 20,
    width: 65,
  },
  categoryIconContainer: {
    width: 57,
    height: 57,
    borderRadius: 18,
    backgroundColor: '#F0F7F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: 25,
  },
  categoryName: {
    fontSize: 11,
    color: '#555555',
    marginTop: 8,
  },
  businessCard: {
    width: 265,
    marginLeft: 20,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    overflow: 'hidden',
  },
  businessImage: {
    width: '100%',
    height: 135,
    backgroundColor: '#EAF1EC',
  },
  businessDetails: {
    padding: 12,
  },
  businessNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  businessName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#172B24',
    flex: 1,
  },
  rating: {
    fontSize: 11,
    color: '#D69B28',
    fontWeight: '700',
  },
  businessCategory: {
    fontSize: 11,
    color: '#888888',
    marginTop: 6,
  },
  businessLocation: {
    fontSize: 11,
    color: '#777777',
    marginTop: 7,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  productCard: {
    width: '48%',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    backgroundColor: '#FFFFFF',
    marginBottom: 15,
    overflow: 'hidden',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 125,
    backgroundColor: '#F1F4F1',
  },
  favoriteButton: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteIcon: {
    color: '#159B62',
    fontSize: 21,
  },
  productDetails: {
    padding: 10,
  },
  productName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#172B24',
  },
  productBusiness: {
    fontSize: 10,
    color: '#999999',
    marginTop: 5,
  },
  productPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: '#159B62',
    marginTop: 8,
  },
});
