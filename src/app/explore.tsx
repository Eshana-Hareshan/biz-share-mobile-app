
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const categories = [
  'All',
  'Food',
  'Fashion',
  'Technology',
  'Beauty',
  'Education',
  'Services',
];

const businessData = [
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
  {
    id: '3',
    name: 'Tech World',
    category: 'Technology',
    location: 'Moratuwa',
    rating: '4.7',
    image:
      'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600',
  },
  {
    id: '4',
    name: 'Beauty House',
    category: 'Beauty',
    location: 'Kalutara',
    rating: '4.6',
    image:
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600',
  },
];

export default function ExploreScreen() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredBusinesses = businessData.filter((business) => {
    const matchesSearch =
      business.name.toLowerCase().includes(search.toLowerCase()) ||
      business.category.toLowerCase().includes(search.toLowerCase()) ||
      business.location.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      selectedCategory === 'All' ||
      business.category.toLowerCase().includes(
        selectedCategory.toLowerCase()
      );

    return matchesSearch && matchesCategory;
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Discover</Text>
          <Text style={styles.subtitle}>
            Find businesses and products you love.
          </Text>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            placeholder="Search businesses, products..."
            placeholderTextColor="#999999"
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categories</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryList}
          >
            {categories.map((category) => (
              <TouchableOpacity
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={[
                  styles.categoryButton,
                  selectedCategory === category &&
                    styles.selectedCategory,
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    selectedCategory === category &&
                      styles.selectedCategoryText,
                  ]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Location */}
        <TouchableOpacity style={styles.locationContainer}>
          <Text style={styles.locationIcon}>📍</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationLabel}>Your location</Text>
            <Text style={styles.locationText}>
              Select your preferred location
            </Text>
          </View>
          <Text style={styles.changeText}>Change</Text>
        </TouchableOpacity>

        {/* Business Results */}
        <View style={styles.section}>
          <View style={styles.resultHeader}>
            <Text style={styles.sectionTitle}>Explore businesses</Text>
            <Text style={styles.resultCount}>
              {filteredBusinesses.length} results
            </Text>
          </View>

          {filteredBusinesses.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyTitle}>No businesses found</Text>
              <Text style={styles.emptyText}>
                Try another search or category.
              </Text>
            </View>
          ) : (
            filteredBusinesses.map((business) => (
              <TouchableOpacity
                key={business.id}
                style={styles.businessCard}
              >
                <Image
                  source={{ uri: business.image }}
                  style={styles.businessImage}
                />

                <View style={styles.businessDetails}>
                  <View style={styles.nameRow}>
                    <Text style={styles.businessName}>
                      {business.name}
                    </Text>
                    <Text style={styles.rating}>
                      ★ {business.rating}
                    </Text>
                  </View>

                  <Text style={styles.businessCategory}>
                    {business.category}
                  </Text>

                  <Text style={styles.businessLocation}>
                    📍 {business.location}
                  </Text>

                  <View style={styles.viewProfileButton}>
                    <Text style={styles.viewProfileText}>
                      View business
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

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
  searchContainer: {
    height: 53,
    marginHorizontal: 20,
    backgroundColor: '#F5F7F5',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  searchIcon: {
    fontSize: 25,
    color: '#777777',
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#172B24',
  },
  section: {
    marginTop: 27,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#172B24',
  },
  categoryList: {
    marginTop: 15,
    paddingLeft: 20,
  },
  categoryButton: {
    paddingHorizontal: 17,
    paddingVertical: 10,
    backgroundColor: '#F3F6F3',
    borderRadius: 20,
    marginRight: 9,
  },
  selectedCategory: {
    backgroundColor: '#159B62',
  },
  categoryText: {
    color: '#555555',
    fontSize: 12,
    fontWeight: '600',
  },
  selectedCategoryText: {
    color: '#FFFFFF',
  },
  locationContainer: {
    marginHorizontal: 20,
    marginTop: 25,
    padding: 15,
    backgroundColor: '#F0F7F2',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  locationLabel: {
    fontSize: 11,
    color: '#888888',
  },
  locationText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#172B24',
    marginTop: 4,
  },
  changeText: {
    color: '#159B62',
    fontSize: 12,
    fontWeight: '700',
  },
  resultHeader: {
    paddingHorizontal: 20,
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultCount: {
    fontSize: 11,
    color: '#999999',
  },
  businessCard: {
    marginHorizontal: 20,
    marginBottom: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  businessImage: {
    width: '100%',
    height: 155,
    backgroundColor: '#F1F4F1',
  },
  businessDetails: {
    padding: 13,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  businessName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#172B24',
    flex: 1,
  },
  rating: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D69B28',
  },
  businessCategory: {
    fontSize: 12,
    color: '#888888',
    marginTop: 7,
  },
  businessLocation: {
    fontSize: 11,
    color: '#777777',
    marginTop: 7,
  },
  viewProfileButton: {
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: '#EAF6EE',
  },
  viewProfileText: {
    fontSize: 11,
    color: '#159B62',
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 45,
  },
  emptyIcon: {
    fontSize: 35,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#172B24',
    marginTop: 12,
  },
  emptyText: {
    fontSize: 12,
    color: '#999999',
    marginTop: 6,
  },
});
