import React from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    Modal,
    FlatList,
    Platform,
    ActivityIndicator,
    Alert
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Heart, AlertTriangle, Sparkles, Bell, CheckCircle2 } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';

interface Notification {
    id: string;
    type: 'like' | 'fomo_images' | 'price_alert' | 'advisor' | 'system';
    title: string;
    message: string;
    is_read: boolean;
    created_at: string;
    data?: any;
}

interface NotificationsViewProps {
    visible: boolean;
    onClose: () => void;
    onSelect?: (notification: Notification) => void;
}

export default function NotificationsView({ visible, onClose, onSelect }: NotificationsViewProps) {
    const insets = useSafeAreaInsets();
    const [notifications, setNotifications] = React.useState<Notification[]>([]);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        if (visible) {
            fetchNotifications();
            markAllAsRead();
        }
    }, [visible]);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(50);

            if (error) throw error;
            setNotifications(data || []);
        } catch (err) {
            console.error('Error fetching notifications:', err);
        } finally {
            setLoading(false);
        }
    };

    const markAllAsRead = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('user_id', user.id)
                .eq('is_read', false);
        } catch (err) {
            console.error('Error marking read:', err);
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'like': return <Heart size={20} color="#F43F5E" fill="#F43F5E" />;
            case 'fomo_images': return <AlertTriangle size={20} color="#F59E0B" />;
            case 'price_alert': return <AlertTriangle size={20} color="#F43F5E" />;
            case 'advisor': return <Sparkles size={20} color="#8B5CF6" />;
            default: return <Bell size={20} color="#64748B" />;
        }
    };

    const getBgColor = (type: string) => {
        switch (type) {
            case 'like': return '#FFF1F2';
            case 'fomo_images': return '#FEF3C7';
            case 'price_alert': return '#FEF2F2';
            case 'advisor': return '#F3E8FF';
            default: return '#F1F5F9';
        }
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = Math.floor((now.getTime() - date.getTime()) / 60000); // minutes

        if (diff < 60) return `${diff}m ago`;
        if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
        return `${Math.floor(diff / 1440)}d ago`;
    };

    // Render Item
    const renderItem = ({ item }: { item: Notification }) => (
        <TouchableOpacity
            style={[styles.itemContainer, !item.is_read && styles.unreadItem]}
            activeOpacity={0.7}
            onPress={() => onSelect && onSelect(item)}
        >
            <View style={[styles.iconBox, { backgroundColor: getBgColor(item.type) }]}>
                {getIcon(item.type)}
            </View>
            <View style={styles.textContainer}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                <Text style={styles.itemMessage} numberOfLines={2}>{item.message}</Text>
                <Text style={styles.itemTime}>{formatTime(item.created_at)}</Text>
            </View>
            {!item.is_read && <View style={styles.blueDot} />}
        </TouchableOpacity>
    );

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />

                <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Notifications</Text>
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <X size={24} color="#1E293B" />
                        </TouchableOpacity>
                    </View>

                    {/* List */}
                    {loading ? (
                        <ActivityIndicator size="large" color="#0EA5E9" style={{ marginTop: 40 }} />
                    ) : notifications.length === 0 ? (
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIconCircle}>
                                <Bell size={40} color="#CBD5E1" />
                            </View>
                            <Text style={styles.emptyTitle}>No Notifications</Text>
                            <Text style={styles.emptySubtitle}>You're all caught up! Updates will appear here.</Text>
                        </View>
                    ) : (
                        <FlatList
                            data={notifications}
                            renderItem={renderItem}
                            keyExtractor={item => item.id}
                            contentContainerStyle={styles.listContent}
                            showsVerticalScrollIndicator={false}
                        />
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end', // Slide up sheet effect? Or full screen?
        // Let's do a full screen sheet with transparent top if needed, or simple modal
    },
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        marginTop: 60, // Leave some space at top
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -5 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        paddingTop: 20,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1E293B',
        fontFamily: 'Poppins_700Bold',
    },
    closeButton: {
        padding: 5,
        backgroundColor: '#F1F5F9',
        borderRadius: 20,
    },
    listContent: {
        padding: 16,
    },
    itemContainer: {
        flexDirection: 'row',
        alignItems: 'center', // Changed to center for better look
        padding: 16,
        backgroundColor: '#FFFFFF',
        marginBottom: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    unreadItem: {
        backgroundColor: '#F0F9FF',
        borderColor: '#E0F2FE',
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    textContainer: {
        flex: 1,
    },
    itemTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 4,
        fontFamily: 'Poppins_600SemiBold',
    },
    itemMessage: {
        fontSize: 13,
        color: '#64748B',
        lineHeight: 18,
        fontFamily: 'Poppins_400Regular',
    },
    itemTime: {
        fontSize: 11,
        color: '#94A3B8',
        marginTop: 6,
        fontWeight: '500',
    },
    blueDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#0EA5E9',
        marginLeft: 8,
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
        marginTop: -50,
    },
    emptyIconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 22,
    }
});
