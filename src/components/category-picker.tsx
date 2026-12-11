import React, { useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import {
  CategoryOption,
  ListingType,
  getCategoriesForListingType,
  findCategoryByName,
  PRODUCT_CATEGORIES,
  SERVICE_CATEGORIES,
} from "@/constants/categories";
import { useAppTheme } from "@/context/theme-context";

interface CategoryPickerProps {
  listingType?: ListingType | "ALL";
  selectedCategory: string;
  onSelectCategory: (categoryName: string) => void;
  onSelectListingType?: (type: ListingType | "ALL") => void;
  placeholder?: string;
  includeAllOption?: boolean;
  label?: string;
}

export default function CategoryPicker({
  listingType = "PRODUCT",
  selectedCategory,
  onSelectCategory,
  onSelectListingType,
  placeholder = "Select a category",
  includeAllOption = false,
  label,
}: CategoryPickerProps) {
  const { colors } = useAppTheme();

  const [visible, setVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [stepType, setStepType] = useState<ListingType | null>(
    listingType === "ALL" ? null : listingType
  );

  const effectiveType: ListingType | null =
    listingType === "ALL" ? stepType : listingType;

  const categories = useMemo<CategoryOption[]>(() => {
    if (!effectiveType) {
      return [];
    }
    return getCategoriesForListingType(effectiveType);
  }, [effectiveType]);

  const selectedMeta = useMemo(
    () =>
      findCategoryByName(
        selectedCategory,
        listingType === "ALL" ? undefined : listingType
      ),
    [selectedCategory, listingType]
  );

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const openModal = () => {
    if (listingType === "ALL") {
      // If a specific category is already selected, pre-select its type or let user choose Product vs Service first
      setStepType(null);
    } else {
      setStepType(listingType);
    }
    setSearchQuery("");
    setVisible(true);
  };

  const handleClose = () => {
    setVisible(false);
    setSearchQuery("");
  };

  const handleSelect = (
    categoryName: string,
    overrideType?: ListingType | "ALL"
  ) => {
    if (overrideType && onSelectListingType) {
      onSelectListingType(overrideType);
    } else if (effectiveType && onSelectListingType) {
      onSelectListingType(effectiveType);
    }
    onSelectCategory(categoryName);
    setVisible(false);
    setSearchQuery("");
  };

  const modalTitle =
    effectiveType === "PRODUCT"
      ? "Product Categories"
      : effectiveType === "SERVICE"
        ? "Service Categories"
        : label || "Select Type First";

  const showTypeChooser = listingType === "ALL" && stepType === null;

  return (
    <>
      <TouchableOpacity
        style={[
          styles.selectorButton,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
        activeOpacity={0.8}
        onPress={openModal}
      >
        <View style={styles.selectorContent}>
          <View style={styles.selectorTopRow}>
            {selectedMeta?.icon ? (
              <Text style={styles.selectorIcon}>{selectedMeta.icon}</Text>
            ) : (
              <Ionicons
                name="grid-outline"
                size={18}
                color={
                  selectedCategory && selectedCategory !== "All"
                    ? colors.primary
                    : colors.textMuted
                }
              />
            )}
            <Text
              style={[
                styles.selectorText,
                { color: colors.text },
                (!selectedCategory || selectedCategory === "All") && {
                  color: colors.textMuted,
                  fontWeight: "500",
                },
              ]}
              numberOfLines={1}
            >
              {selectedCategory || placeholder}
            </Text>
          </View>

          {selectedMeta?.description ? (
            <Text
              style={[styles.selectorDescription, { color: colors.textMuted }]}
              numberOfLines={2}
            >
              {selectedMeta.description}
            </Text>
          ) : null}
        </View>

        <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
      </TouchableOpacity>

      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleClose}
      >
        <SafeAreaView
          style={[
            styles.modalContainer,
            { backgroundColor: colors.background },
          ]}
        >
          <View
            style={[styles.modalHeader, { borderBottomColor: colors.border }]}
          >
            <View style={{ flex: 1 }}>
              {listingType === "ALL" && stepType !== null && (
                <TouchableOpacity
                  style={styles.backStepBtn}
                  onPress={() => {
                    setStepType(null);
                    setSearchQuery("");
                  }}
                >
                  <Ionicons
                    name="arrow-back"
                    size={16}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.backStepText, { color: colors.primary }]}
                  >
                    Product or Service
                  </Text>
                </TouchableOpacity>
              )}

              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {showTypeChooser ? "Product or Service?" : modalTitle}
              </Text>
              <Text
                style={[styles.modalSubtitle, { color: colors.textMuted }]}
              >
                {showTypeChooser
                  ? "First select Product or Service to view its categories"
                  : effectiveType === "PRODUCT"
                    ? "Showing categories for Products"
                    : "Showing categories for Services"}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeButton,
                { backgroundColor: colors.surfaceAlt },
              ]}
              onPress={handleClose}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          {showTypeChooser ? (
            <View style={styles.typeChooserBody}>
              <TouchableOpacity
                style={[
                  styles.typeChoiceCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
                activeOpacity={0.85}
                onPress={() => setStepType("PRODUCT")}
              >
                <View
                  style={[
                    styles.typeChoiceIconBox,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Text style={styles.typeChoiceEmoji}>📦</Text>
                </View>
                <View style={styles.typeChoiceInfo}>
                  <Text style={[styles.typeChoiceTitle, { color: colors.text }]}>
                    Product
                  </Text>
                  <Text
                    style={[
                      styles.typeChoiceDesc,
                      { color: colors.textMuted },
                    ]}
                  >
                    {PRODUCT_CATEGORIES.length} product categories — groceries,
                    electronics, clothing, hardware & more
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.primary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeChoiceCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
                activeOpacity={0.85}
                onPress={() => setStepType("SERVICE")}
              >
                <View
                  style={[
                    styles.typeChoiceIconBox,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Text style={styles.typeChoiceEmoji}>🛠️</Text>
                </View>
                <View style={styles.typeChoiceInfo}>
                  <Text style={[styles.typeChoiceTitle, { color: colors.text }]}>
                    Service
                  </Text>
                  <Text
                    style={[
                      styles.typeChoiceDesc,
                      { color: colors.textMuted },
                    ]}
                  >
                    {SERVICE_CATEGORIES.length} service categories — repairs,
                    cleaning, beauty, tutoring, transport & more
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.primary}
                />
              </TouchableOpacity>

              {includeAllOption && (
                <TouchableOpacity
                  style={[
                    styles.allResetCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => handleSelect("All", "ALL")}
                >
                  <Text style={styles.optionIcon}>🌟</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionName, { color: colors.text }]}>
                      All Products & Services
                    </Text>
                    <Text
                      style={[
                        styles.optionDescription,
                        { color: colors.textMuted },
                      ]}
                    >
                      Clear category filter and show everything
                    </Text>
                  </View>
                  {selectedCategory === "All" && (
                    <Ionicons
                      name="checkmark-circle"
                      size={22}
                      color={colors.primary}
                    />
                  )}
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <>
              <View
                style={[styles.searchBox, { backgroundColor: colors.inputBg }]}
              >
                <Ionicons
                  name="search-outline"
                  size={19}
                  color={colors.textMuted}
                />
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="Search category or items..."
                  placeholderTextColor={colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <Ionicons
                      name="close-circle"
                      size={18}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                )}
              </View>

              <FlatList
                data={filteredCategories}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={
                  includeAllOption ? (
                    <TouchableOpacity
                      style={[
                        styles.optionCard,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                        },
                        selectedCategory === "All" && {
                          borderColor: colors.primary,
                          backgroundColor: colors.primarySoft,
                        },
                      ]}
                      onPress={() => handleSelect("All")}
                    >
                      <View
                        style={[
                          styles.optionIconBox,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Text style={styles.optionIcon}>
                          {effectiveType === "PRODUCT" ? "📦" : "🛠️"}
                        </Text>
                      </View>
                      <View style={styles.optionInfo}>
                        <Text
                          style={[styles.optionName, { color: colors.text }]}
                        >
                          {effectiveType === "PRODUCT"
                            ? "All Products"
                            : "All Services"}
                        </Text>
                        <Text
                          style={[
                            styles.optionDescription,
                            { color: colors.textMuted },
                          ]}
                        >
                          {effectiveType === "PRODUCT"
                            ? "Show all products across every product category."
                            : "Show all services across every service category."}
                        </Text>
                      </View>
                      {selectedCategory === "All" && (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color={colors.primary}
                        />
                      )}
                    </TouchableOpacity>
                  ) : undefined
                }
                renderItem={({ item }) => {
                  const isSelected =
                    selectedCategory.toLowerCase() === item.name.toLowerCase();

                  return (
                    <TouchableOpacity
                      style={[
                        styles.optionCard,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                        },
                        isSelected && {
                          borderColor: colors.primary,
                          backgroundColor: colors.primarySoft,
                        },
                      ]}
                      activeOpacity={0.8}
                      onPress={() => handleSelect(item.name)}
                    >
                      <View
                        style={[
                          styles.optionIconBox,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Text style={styles.optionIcon}>{item.icon}</Text>
                      </View>

                      <View style={styles.optionInfo}>
                        <View style={styles.optionHeaderRow}>
                          <Text
                            style={[styles.optionName, { color: colors.text }]}
                          >
                            {item.name}
                          </Text>
                          <View
                            style={[
                              styles.typePill,
                              { backgroundColor: colors.primarySoft },
                            ]}
                          >
                            <Text
                              style={[
                                styles.typePillText,
                                { color: colors.primary },
                              ]}
                            >
                              {item.listingType === "PRODUCT"
                                ? "Product"
                                : "Service"}
                            </Text>
                          </View>
                        </View>
                        <Text
                          style={[
                            styles.optionDescription,
                            { color: colors.textMuted },
                          ]}
                        >
                          {item.description}
                        </Text>
                      </View>

                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color={colors.primary}
                        />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.emptyBox}>
                    <Ionicons
                      name="search-outline"
                      size={36}
                      color={colors.textMuted}
                    />
                    <Text
                      style={[styles.emptyText, { color: colors.textMuted }]}
                    >
                      No matching categories found.
                    </Text>
                  </View>
                }
              />
            </>
          )}
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  selectorButton: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  selectorContent: {
    flex: 1,
  },
  selectorTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  selectorIcon: {
    fontSize: 18,
  },
  selectorText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  selectorDescription: {
    fontSize: 12,
    marginTop: 5,
    lineHeight: 17,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  backStepBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 4,
  },
  backStepText: {
    fontSize: 12,
    fontWeight: "700",
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "800",
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 3,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  typeChooserBody: {
    padding: 20,
    gap: 14,
  },
  typeChoiceCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  typeChoiceIconBox: {
    width: 54,
    height: 54,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  typeChoiceEmoji: {
    fontSize: 28,
  },
  typeChoiceInfo: {
    flex: 1,
  },
  typeChoiceTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  typeChoiceDesc: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  allResetCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    marginTop: 4,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 8,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 30,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  optionIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  optionIcon: {
    fontSize: 22,
  },
  optionInfo: {
    flex: 1,
  },
  optionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  optionName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
  },
  typePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typePillText: {
    fontSize: 10,
    fontWeight: "700",
  },
  optionDescription: {
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  emptyBox: {
    alignItems: "center",
    paddingVertical: 50,
  },
  emptyText: {
    marginTop: 10,
    fontSize: 13,
  },
});
