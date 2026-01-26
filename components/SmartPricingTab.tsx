import React from 'react';
import {
    StyleSheet,
    View,
    Text,
    Dimensions,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles, TrendingDown, AlertCircle, CheckCircle2, ChevronRight, ArrowLeft, Home } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { geminiService } from '../services/gemini';

const { width } = Dimensions.get('window');

export default function SmartPricingTab() {
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = React.useState(true);
    const [statsLoading, setStatsLoading] = React.useState(false);
    const [userProperties, setUserProperties] = React.useState<any[]>([]);
    const [selectedPropertyId, setSelectedPropertyId] = React.useState<string | null>(null);
    const [stats, setStats] = React.useState({
        currentPrice: 0,
        recommendedPrice: 0,
        marketAverage: 0,
        demandLevel: 'High', // Default to High to avoid "Unknown" scary text before load
        timeToSell: { current: 'Analyzing...', recommended: 'Analyzing...' },
        percentageDiff: 0,
        insightText: 'Analyzing market data...',
        cityName: '',
        dataPoints: 0,
        isHeuristic: false,
        userPricePerSqft: 0,
        area: 0,
        localMarketRate: 0
    });

    const [refreshing, setRefreshing] = React.useState(false);
    const selectedProperty = React.useMemo(() =>
        userProperties.find(p => p.id === selectedPropertyId),
        [userProperties, selectedPropertyId]);

    const onRefresh = React.useCallback(async () => {
        setRefreshing(true);
        if (selectedPropertyId) {
            const prop = userProperties.find(p => p.id === selectedPropertyId);
            if (prop) await fetchMarketInsights(prop);
        } else {
            await fetchUserProperties();
        }
        setRefreshing(false);
    }, [selectedPropertyId, userProperties]);

    const fetchMarketInsights = async (property: any, forceRefresh: boolean = false) => {
        if (!property) return;
        try {
            setStatsLoading(true);
            setStats(prev => ({ ...prev, insightText: 'Analyzing market data...' }));

            // Re-fetch the property to ensure we have the LATEST price/details 
            const { data: freshProp, error: propError } = await supabase
                .from('properties')
                .select('*')
                .eq('id', property.id)
                .single();

            if (propError) throw propError;
            const activeProperty = freshProp || property;

            const myPrice = activeProperty.price;
            const myAddress = activeProperty.address || 'Hyderabad';
            const myBhk = activeProperty.bhk || '3 BHK';

            // --- 7-DAY CACHE CHECK ---
            const cachedValuation = activeProperty.ai_valuation;
            const cachedDate = activeProperty.ai_valuation_date;
            const cachedInsight = activeProperty.ai_valuation_insight;
            const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

            if (!forceRefresh && cachedValuation && cachedDate && new Date(cachedDate) > sevenDaysAgo) {
                // USE CACHED RESULT
                console.log('[Cache] Using cached AI valuation (within 7 days)');
                setStats({
                    currentPrice: myPrice,
                    recommendedPrice: cachedValuation,
                    marketAverage: 0,
                    demandLevel: 'High',
                    timeToSell: { current: 'N/A', recommended: 'N/A' },
                    percentageDiff: cachedValuation > 0 ? ((myPrice - cachedValuation) / cachedValuation) * 100 : 0,
                    insightText: cachedInsight || 'Using cached valuation.',
                    cityName: myAddress,
                    dataPoints: 0,
                    isHeuristic: false,
                    userPricePerSqft: activeProperty.area_value > 0 ? (myPrice / activeProperty.area_value) : 0,
                    area: activeProperty.area_value || 0,
                    localMarketRate: activeProperty.ai_sqft_rate || 0
                });
                return;
            }

            // --- FRESH CALCULATION ---
            console.log('[Cache] Cache expired or missing. Fetching fresh AI valuation.');
            const aiAdvice = await geminiService.generatePricingAdvice(activeProperty);

            if (aiAdvice) {
                // STORE IN SUPABASE FOR CACHING
                const { error: updateError } = await supabase
                    .from('properties')
                    .update({
                        ai_valuation: aiAdvice.recommendedPrice,
                        ai_valuation_insight: aiAdvice.insight,
                        ai_valuation_date: new Date().toISOString(),
                        ai_sqft_rate: aiAdvice.sqftRate || 0
                    })
                    .eq('id', activeProperty.id);

                if (updateError) console.warn('[Cache] Failed to store valuation:', updateError);

                setStats({
                    currentPrice: myPrice,
                    recommendedPrice: aiAdvice.recommendedPrice,
                    marketAverage: 0,
                    demandLevel: 'High',
                    timeToSell: { current: 'N/A', recommended: 'N/A' },
                    percentageDiff: aiAdvice.recommendedPrice > 0 ? ((myPrice - aiAdvice.recommendedPrice) / aiAdvice.recommendedPrice) * 100 : 0,
                    insightText: aiAdvice.insight,
                    cityName: myAddress,
                    dataPoints: 0,
                    isHeuristic: aiAdvice.isHeuristic || false,
                    userPricePerSqft: activeProperty.area_value > 0 ? (myPrice / activeProperty.area_value) : 0,
                    area: activeProperty.area_value || 0,
                    localMarketRate: aiAdvice.sqftRate || 0
                });
            } else {
                // Extreme Fallback
                setStats(prev => ({
                    ...prev,
                    currentPrice: myPrice,
                    recommendedPrice: 5500000,
                    isHeuristic: true,
                    insightText: 'AI is currently unavailable. Using default market estimate.'
                }));
            }
        } catch (err) {
            console.error('Error fetching pricing:', err);
            setStats(prev => ({
                ...prev,
                insightText: 'Could not connect to AI. Please check your internet or try again later.'
            }));
        } finally {
            setStatsLoading(false);
        }
    };

    const handleUpdatePrice = async () => {
        if (!selectedPropertyId || !stats.recommendedPrice) return;

        try {
            setStatsLoading(true);
            const { error } = await supabase
                .from('properties')
                .update({ price: stats.recommendedPrice })
                .eq('id', selectedPropertyId);

            if (error) throw error;

            // Success: Re-fetch insights for the updated property
            const { data: updatedProp } = await supabase
                .from('properties')
                .select('*')
                .eq('id', selectedPropertyId)
                .single();

            if (updatedProp) {
                // 1. Update the local list of properties
                setUserProperties(prev => prev.map(p => p.id === selectedPropertyId ? updatedProp : p));

                // 2. SILENT UPDATE: Update the local stats state WITHOUT re-triggering AI analysis
                // This prevents the "rereading" and "shifting price" user reported.
                setStats(prev => ({
                    ...prev,
                    currentPrice: stats.recommendedPrice,
                    percentageDiff: 0 // They are now perfectly aligned
                }));
            }

            alert('Price updated successfully!');
        } catch (err) {
            console.error('Error updating price:', err);
            alert('Failed to update price. Please try again.');
        } finally {
            setStatsLoading(false);
        }
    };

    const fetchUserProperties = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data: properties, error } = await supabase
                .from('properties')
                .select('*')
                .eq('seller_id', user.id)
                .eq('status', 'active');

            if (error) throw error;
            setUserProperties(properties || []);
        } catch (err) {
            console.error('Error fetching properties:', err);
        } finally {
            setLoading(false);
        }
    };

    React.useEffect(() => {
        fetchUserProperties();

        // Polling or simple refresh on selection can also work, but for now we'll fetch on mount
        // and on selection in the list.
    }, []);

    const formatPrice = (price: number) => {
        if (!price || isNaN(price)) return '₹ 0';
        if (price >= 10000000) {
            const cr = price / 10000000;
            return `₹ ${cr.toFixed(2)} Cr`;
        }
        const lk = price / 100000;
        return `₹ ${lk.toFixed(2)} L`;
    };

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#0EA5E9" />
                <Text style={{ fontFamily: 'Poppins_500Medium', color: '#64748B', marginTop: 12 }}>Loading properties...</Text>
            </View>
        );
    }

    if (!selectedPropertyId) {
        return (
            <View style={styles.container}>
                <LinearGradient
                    colors={['#0EA5E9', '#6366F1']}
                    style={[styles.headerGradient, { paddingTop: insets.top + 20 }]}
                >
                    <View style={styles.headerContent}>
                        <View style={styles.headerTextContainer}>
                            <View style={styles.tagContainer}>
                                <Sparkles size={14} color="#FFD700" fill="#FFD700" />
                                <Text style={styles.aiTag}>SMART INSIGHTS</Text>
                            </View>
                            <Text style={styles.headerTitle}>Select Property</Text>
                            <Text style={styles.headerSubtitle}>Choose a property to analyze its market position</Text>
                        </View>
                    </View>
                </LinearGradient>

                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                    {userProperties.length > 0 ? (
                        userProperties.map((prop) => (
                            <TouchableOpacity
                                key={prop.id}
                                style={styles.propertyCard}
                                onPress={() => {
                                    setSelectedPropertyId(prop.id);
                                    fetchMarketInsights(prop);
                                }}
                                activeOpacity={0.7}
                            >
                                <View style={styles.propertyInfo}>
                                    <Text style={styles.propertyName}>{prop.property_name || 'Listing'}</Text>
                                    <Text style={styles.propertyMeta}>{prop.bhk} • {prop.address}</Text>
                                    <Text style={styles.propertyPrice}>{formatPrice(prop.price)}</Text>
                                </View>
                                <ChevronRight size={20} color="#94A3B8" />
                            </TouchableOpacity>
                        ))
                    ) : (
                        <View style={styles.emptyContainer}>
                            <AlertCircle size={48} color="#CBD5E1" />
                            <Text style={styles.emptyText}>No active properties found.</Text>
                            <Text style={styles.emptySubtext}>List your property first to get pricing insights.</Text>
                        </View>
                    )}
                    <View style={{ height: 40 }} />
                </ScrollView>
            </View>
        );
    }

    if (statsLoading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#0EA5E9" />
                <Text style={{ fontFamily: 'Poppins_500Medium', color: '#64748B', marginTop: 12 }}>AI is analyzing the market...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#0EA5E9', '#6366F1']}
                style={[styles.headerGradient, { paddingTop: insets.top + 20 }]}
            >
                <View style={styles.headerContent}>
                    <TouchableOpacity
                        onPress={() => setSelectedPropertyId(null)}
                        style={styles.backButton}
                    >
                        <ArrowLeft size={24} color="#FFFFFF" />
                    </TouchableOpacity>
                    <View style={styles.headerTextContainer}>
                        <View style={styles.tagContainer}>
                            <Sparkles size={14} color="#FFD700" fill="#FFD700" />
                            <Text style={styles.aiTag}>AI ANALYSIS</Text>
                        </View>
                        <Text style={styles.headerTitle}>Price Predictor</Text>
                        <Text style={styles.headerSubtitle}>
                            {stats.cityName
                                ? `Market analysis for ${stats.cityName}`
                                : 'Analyzing market data...'}
                        </Text>
                    </View>
                </View>
            </LinearGradient>

            <ScrollView
                style={styles.content}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFFFFF" />
                }
            >
                {/* 0. Property Summary Card */}
                {selectedProperty && (
                    <View style={styles.card}>
                        <View style={styles.propertyHeaderSummary}>
                            <View style={styles.propertyAvatar}>
                                <Home size={24} color="#0EA5E9" />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.propertyNameSummary}>{selectedProperty.property_name || 'Listing'}</Text>
                                <Text style={styles.propertyAddressSummary}>{selectedProperty.address}</Text>
                            </View>
                        </View>

                        <View style={styles.summaryGrid}>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryLabel}>BHK</Text>
                                <Text style={styles.summaryValue}>{selectedProperty.bhk || 'N/A'}</Text>
                            </View>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryLabel}>Age</Text>
                                <Text style={styles.summaryValue}>{selectedProperty.property_age || 0} Yrs</Text>
                            </View>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryLabel}>Lift</Text>
                                <Text style={styles.summaryValue}>{selectedProperty.has_lift ? 'Yes' : 'No'}</Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* 1. Main Insight Card */}
                {stats.currentPrice > 0 && (
                    <View style={[styles.card, styles.mainCard]}>
                        <View style={styles.insightHeader}>
                            <TrendingDown size={20} color={stats.percentageDiff > 5 ? "#EF4444" : "#16A34A"} />
                            <Text style={[styles.insightTitle, { color: stats.percentageDiff > 5 ? "#991B1B" : "#166534" }]}>
                                {stats.percentageDiff > 5 ? "Price Alert" : "Price Insight"}
                            </Text>
                        </View>
                        <Text style={styles.insightText}>
                            {stats.insightText}
                        </Text>
                        <View style={styles.divider} />
                        <View style={styles.comparisonRow}>
                            <View>
                                <Text style={styles.comparisonLabel}>Your Price</Text>
                                <Text style={styles.comparisonValueRed}>{formatPrice(stats.currentPrice)}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={styles.comparisonLabel}>{stats.isHeuristic ? 'Market Estimate' : 'AI Recommended'}</Text>
                                <Text style={styles.comparisonValueGreen}>{formatPrice(stats.recommendedPrice)}</Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* 2. Visual Price Scale */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Market Position</Text>
                    <View style={styles.scaleContainer}>
                        <LinearGradient
                            colors={['#22C55E', '#3B82F6', '#EF4444']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.scaleBar}
                        />
                        <View style={styles.scaleLabels}>
                            <Text style={styles.scaleLabelText}>Hot Deal</Text>
                            <Text style={styles.scaleLabelText}>Fair</Text>
                            <Text style={styles.scaleLabelText}>Premium</Text>
                        </View>

                        {/* AI Price Marker - Always Center/Fair Benchmark */}
                        <View style={[styles.markerContainer, { left: '48%' }]}>
                            <View style={[styles.markerLine, { backgroundColor: '#3B82F6' }]} />
                            <View style={[styles.markerBubble, { backgroundColor: '#EFF6FF' }]}>
                                <Text style={[styles.markerText, { color: '#1D4ED8' }]}>{stats.isHeuristic ? 'Estimate' : 'AI Price'}</Text>
                            </View>
                        </View>

                        {/* User Price Marker - Dynamic */}
                        <View style={[styles.markerContainer, {
                            left: (() => {
                                if (!stats.recommendedPrice) return '85%'; // Fallback
                                const ratio = stats.currentPrice / stats.recommendedPrice;
                                // Map ratio: 0.7 (-30%) -> 0%, 1.0 -> 50%, 1.3 (+30%) -> 100%
                                // Formula: 50 + (ratio - 1) * 166.66
                                // Let's simplify: Range is 0.6 to 1.4 ( +/- 40%)
                                let pct = 50 + (ratio - 1) * 125;
                                pct = Math.max(5, Math.min(95, pct)); // Clamp
                                return `${pct}%`;
                            })()
                        }]}>
                            <View style={[styles.markerLine, { backgroundColor: '#EF4444' }]} />
                            <View style={[styles.markerBubble, { backgroundColor: '#FEE2E2' }]}>
                                <Text style={[styles.markerText, { color: '#991B1B' }]}>You</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* 3. Detailed Calculation Breakdown (Moved up) */}
                <View style={[styles.card, { backgroundColor: '#F8FAFC' }]}>
                    <Text style={styles.cardTitle}>Valuation Breakdown</Text>

                    <View style={styles.calcRow}>
                        <Text style={styles.calcLabel}>Locality Market Rate (avg)</Text>
                        <Text style={styles.calcValue}>
                            ₹ {stats.localMarketRate > 0 ? Math.round(stats.localMarketRate).toLocaleString('en-IN') : '0'}/sqft
                        </Text>
                    </View>

                    <View style={styles.calcRow}>
                        <Text style={styles.calcLabel}>Your Current Listing Rate</Text>
                        <Text style={[styles.calcValue, { color: stats.percentageDiff > 5 ? '#EF4444' : '#16A34A' }]}>
                            ₹ {Math.round(stats.userPricePerSqft).toLocaleString('en-IN')}/sqft
                        </Text>
                    </View>

                    <View style={styles.calcDivider} />

                    <View style={styles.calcRow}>
                        <Text style={styles.calcLabelBold}>Recommended Rate</Text>
                        <Text style={styles.calcValueBold}>
                            ₹ {stats.area > 0 ? Math.round(stats.recommendedPrice / stats.area).toLocaleString('en-IN') : '0'}/sqft
                        </Text>
                    </View>

                    <View style={styles.calcInfoBox}>
                        <AlertCircle size={16} color="#64748B" />
                        <Text style={styles.calcInfoText}>
                            The recommendation factors in building age depreciation and available amenities compared to the {stats.cityName} average.
                        </Text>
                    </View>
                </View>

                {/* Action Button */}
                <TouchableOpacity
                    style={styles.updateButton}
                    activeOpacity={0.8}
                    onPress={handleUpdatePrice}
                    disabled={statsLoading}
                >
                    <LinearGradient
                        colors={['#0EA5E9', '#2563EB']}
                        style={[styles.gradientButton, statsLoading && { opacity: 0.7 }]}
                    >
                        {statsLoading ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <>
                                <CheckCircle2 size={20} color="#FFFFFF" />
                                <Text style={styles.buttonText}>Update Price to {formatPrice(stats.recommendedPrice)}</Text>
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    headerGradient: {
        paddingBottom: 24,
        paddingHorizontal: 24,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
    },
    headerContent: {
        gap: 8,
    },
    backButton: {
        marginBottom: 12,
        alignSelf: 'flex-start',
    },
    headerTextContainer: {
        gap: 4,
    },
    tagContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 4,
        marginBottom: 8,
    },
    aiTag: {
        fontSize: 10,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: 1,
    },
    headerTitle: {
        fontSize: 28,
        fontFamily: 'Poppins_700Bold',
        color: '#FFFFFF',
    },
    headerSubtitle: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: 'rgba(255, 255, 255, 0.9)',
    },
    content: {
        flex: 1,
        marginTop: -20, // Overlap the header
        paddingHorizontal: 20,
    },
    propertyCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
    },
    propertyInfo: {
        flex: 1,
    },
    propertyName: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    propertyMeta: {
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        marginTop: 2,
    },
    propertyPrice: {
        fontSize: 14,
        fontFamily: 'Poppins_700Bold',
        color: '#0EA5E9',
        marginTop: 4,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 100,
        paddingHorizontal: 40,
    },
    emptyText: {
        fontSize: 18,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginTop: 16,
    },
    emptySubtext: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        textAlign: 'center',
        marginTop: 8,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
    },
    mainCard: {
        borderWidth: 1,
        borderColor: '#FEE2E2', // Slight red tint border
        backgroundColor: '#FEF2F2', // Slight red tint background
    },
    insightHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    insightTitle: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#991B1B',
    },
    insightText: {
        fontSize: 15,
        fontFamily: 'Poppins_400Regular',
        color: '#7F1D1D',
        lineHeight: 22,
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        marginVertical: 16,
    },
    comparisonRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },
    comparisonLabel: {
        fontSize: 12,
        fontFamily: 'Poppins_500Medium',
        color: '#7F1D1D',
        marginBottom: 2,
    },
    comparisonValueRed: {
        fontSize: 20,
        fontFamily: 'Poppins_700Bold',
        color: '#EF4444',
    },
    comparisonValueGreen: {
        fontSize: 20,
        fontFamily: 'Poppins_700Bold',
        color: '#16A34A',
    },
    cardTitle: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginBottom: 24,
    },
    scaleContainer: {
        height: 80,
        justifyContent: 'center',
        position: 'relative',
        marginTop: 10,
    },
    scaleBar: {
        height: 12,
        borderRadius: 6,
        width: '100%',
        opacity: 0.8,
    },
    scaleLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
    },
    scaleLabelText: {
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
        color: '#94A3B8',
        width: 60,
        textAlign: 'center',
    },
    markerContainer: {
        position: 'absolute',
        top: -40,
        alignItems: 'center',
        height: 100, // To span through the bar
    },
    markerBubble: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        marginBottom: 4,
    },
    markerText: {
        fontSize: 11,
        fontWeight: '700',
    },
    markerLine: {
        width: 2,
        height: 40, // Length of line pointing down to bar
        borderRadius: 1,
    },
    timeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    timeBox: {
        flex: 1,
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        alignItems: 'center',
    },
    timeBoxInactive: {
        opacity: 0.6,
    },
    timeBoxActive: {
        backgroundColor: '#F0FDF4',
        borderColor: '#DCFCE7',
    },
    timeLabel: {
        fontSize: 10,
        color: '#64748B',
        marginBottom: 4,
        fontFamily: 'Poppins_500Medium',
    },
    timeValueRed: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#EF4444',
    },
    timeValueGreen: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#16A34A',
    },
    arrowContainer: {
        width: 30,
        alignItems: 'center',
    },
    recommendedBadge: {
        position: 'absolute',
        top: -10,
        backgroundColor: '#16A34A',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    recommendedText: {
        fontSize: 8,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    updateButton: {
        marginTop: 8,
        marginBottom: 20,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 8,
    },
    gradientButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        gap: 8,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
    },
    timeBoxSingle: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0F9FF',
        padding: 20,
        borderRadius: 16,
        gap: 16,
        borderWidth: 1,
        borderColor: '#E0F2FE',
    },
    timeValueSingle: {
        fontSize: 24,
        fontFamily: 'Poppins_700Bold',
        color: '#0369A1',
    },
    timeLabelSingle: {
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        color: '#0EA5E9',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    calcRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    calcLabel: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
    },
    calcValue: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    calcDivider: {
        height: 1,
        backgroundColor: '#E2E8F0',
        marginVertical: 12,
    },
    calcLabelBold: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    calcValueBold: {
        fontSize: 18,
        fontFamily: 'Poppins_700Bold',
        color: '#16A34A',
    },
    calcInfoBox: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        padding: 12,
        borderRadius: 12,
        marginTop: 16,
        gap: 8,
        alignItems: 'flex-start',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    calcInfoText: {
        flex: 1,
        fontSize: 11,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        lineHeight: 16,
    },
    propertyHeaderSummary: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
    },
    propertyAvatar: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#F0F9FF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    propertyNameSummary: {
        fontSize: 18,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    propertyAddressSummary: {
        fontSize: 13,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
    },
    summaryGrid: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 4,
    },
    summaryItem: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        padding: 8,
        borderRadius: 8,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    summaryLabel: {
        fontSize: 10,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
        textTransform: 'uppercase',
    },
    summaryValue: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginTop: 2,
    },
});
