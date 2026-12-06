
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const savedBusinesses = [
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
    category: 'Fashion',
    location: 'Colombo',
    rating: '4.9',
    image:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600',
  },
];

const savedProducts = [
  {
    id: '1',
    name: 'Classic Sneakers',
    business: 'Urban Fashion',
    price: 'Rs. 4,500',
    image:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',
  },
  {
    id: '2',
    name: 'Wireless Headphones',
    business: 'Tech Store',
    price: 'Rs. 8,900',
    image:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
  },
];

export default function FavoritesScreen() {
  const [activeTab, setActiveTab] = useState('Businesses');
  const [businesses, setBusinesses] = useState(savedBusinesses);
  const [products, setProducts] = useState(savedProducts);

  const removeBusiness = (id: string) => {
    setBusinesses((previous) =>
      previous.filter((business) => business.id !== id)
    );
  };

  const removeProduct = (id: string) => {
    setProducts((previous) =>
      previous.filter((product) => product.id !== id)
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Favorites</Text>
          <Text style={styles.subtitle}>
            Your saved businesses and products.
          </Text>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            onPress={() => setActiveTab('Businesses')}
            style={[
              styles.tab,
              activeTab === 'Businesses' && styles.activeTab,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'Businesses' && styles.activeTabText,
              ]}
            >
              Businesses ({businesses.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('Products')}
            style={[
              styles.tab,
              activeTab === 'Products' && styles.activeTab,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'Products' && styles.activeTabText,
              ]}
            >
              Products ({products.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Business Favorites */}
        {activeTab === 'Businesses' && (
          <View style={styles.listContainer}>
            {businesses.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>♡</Text>
                <Text style={styles.emptyTitle}>No saved businesses</Text>
                <Text style={styles.emptyText}>
                  Businesses you save will appear here.
                </Text>
              </View>
            ) : (
              businesses.map((business) => (
                <View key={business.id} style={styles.card}>
                  <Image
                    source={{ uri: business.image }}
                    style={styles.businessImage}
                  />

                  <View style={styles.cardDetails}>
                    <Text style={styles.cardTitle}>
                      {business.name}
                    </Text>
                    <Text style={styles.cardSubtitle}>
                      {business.category}
                    </Text>
                    <Text style={styles.location}>
                      📍 {business.location}
                    </Text>
                    <Text style={styles.rating}>
                      ★ {business.rating}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => removeBusiness(business.id)}
                    style={styles.removeButton}
                  >
                    <Text style={styles.removeIcon}>♥</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        {/* Product Favorites */}
        {activeTab === 'Products' && (
          <View style={styles.productGrid}>
            {products.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>♡</Text>
                <Text style={styles.emptyTitle}>No saved products</Text>
                <Text style={styles.emptyText}>
                  Products you save will appear here.
                </Text>
              </View>
            ) : (
              products.map((product) => (
                <View key={product.id} style={styles.productCard}>
                  <Image
                    source={{ uri: product.image }}
                    style={styles.productImage}
                  />

                  <TouchableOpacity
                    onPress={() => removeProduct(product.id)}
                    style={styles.removeProductButton}
                  >
                    <Text style={styles.removeIcon}>♥</Text>
                  </TouchableOpacity>

                  <View style={styles.productDetails}>
                    <Text style={styles.cardTitle}>
                      {product.name}
                    </Text>
                    <Text style={styles.cardSubtitle}>
                      {product.business}
                    </Text>
                    <Text style={styles.price}>
                      {product.price}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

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
    paddingTop: 15,
    paddingBottom: 20,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: '#172B24',
  },
  subtitle: {
    fontSize: 13,
    color: '#888888',
    marginTop: 7,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    padding: 5,
    backgroundColor: '#F3F6F3',
    borderRadius: 13,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: '#159B62',
  },
  tabText: {
    fontSize: 12,
    color: '#777777',
    fontWeight: '600',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  listContainer: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  card: {
    flexDirection: 'row',
    padding: 10,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 15,
    marginBottom: 13,
    alignItems: 'center',
  },
  businessImage: {
    width: 90,
    height: 95,
    borderRadius: 11,
    backgroundColor: '#F1F4F1',
  },
  cardDetails: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#172B24',
  },
  cardSubtitle: {
    fontSize: 11,
    color: '#888888',
    marginTop: 5,
  },
  location: {
    fontSize: 11,
    color: '#777777',
    marginTop: 7,
  },
  rating: {
    fontSize: 11,
    color: '#D69B28',
    fontWeight: '700',
    marginTop: 5,
  },
  removeButton: {
    padding: 8,
  },
  removeIcon: {
    fontSize: 22,
    color: '#159B62',
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 20,
  },
  productCard: {
    width: '48%',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 15,
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 130,
    backgroundColor: '#F1F4F1',
  },
  removeProductButton: {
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
  productDetails: {
    padding: 10,
  },
  price: {
    fontSize: 13,
    fontWeight: '700',
    color: '#159B62',
    marginTop: 8,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
    width: '100%',
  },
  emptyIcon: {
    fontSize: 48,
    color: '#159B62',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#172B24',
    marginTop: 15,
  },
  emptyText: {
    fontSize: 12,
    color: '#999999',
    marginTop: 7,
    textAlign: 'center',
  },
});
