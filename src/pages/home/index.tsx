/**
 * 首页（Spotify 皮肤）
 *
 * 结构：顶部问候行 + 横向筛选胶囊 + 声音胶囊 + 两列紧凑歌单网格 + 迷你播放条 + 三栏底栏
 *
 * 与改造前的差别只在「怎么摆」：数据、导航、建歌单流程都还是原来那套
 * （useLocalPlaylists / useStarredPlaylists / playlist.createLocalPlaylist / stash），
 * 所以插件歌单点进去仍然是原来的详情页，功能没有分叉。
 */
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen } from '@/components/layout/Screen';
import { showToast } from '@/components/overlay';
import { SpotifyBottomNav } from '@/components/spotify/BottomNav';
import { sp, spLayout, spType } from '@/components/spotify/tokens';
import { SpotifyIcon } from '@/components/spotifyIcons';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text as UIText } from '@/components/ui/Text';
import {
    LOCAL_PLAYLIST_TITLE_MAX_LENGTH,
    playlist,
    useLocalPlaylists,
    useStarredPlaylists,
} from '@/core/playlist';
import { space } from '@/design';
import { useT } from '@/i18n';
import { stash } from '@/infra/stash';
import { mediaKey } from '@/utils/media';
import { ListeningCapsule } from '@/widgets/ListeningCapsule';
import { MusicBar } from '@/widgets/MusicBar';
import { showTextPromptPanel } from '@/widgets/overlays/TextPromptPanel';

type Filter = 'all' | 'local' | 'starred';

interface Tile {
    key: string;
    title: string;
    subtitle: string;
    artwork?: string;
    onPress: () => void;
}

const FILTERS: readonly { key: Filter; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'local', label: '歌单' },
    { key: 'starred', label: '收藏' },
];

export default function HomeScreen() {
    const t = useT();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const [filter, setFilter] = useState<Filter>('all');
    const local = useLocalPlaylists();
    const starred = useStarredPlaylists();

    // 两列紧凑网格的卡片宽：内容宽减两列间距再对半
    const gridWidth = width - spLayout.gutter * 2;
    const cellWidth = Math.max(0, (gridWidth - 12) / 2);

    const createPlaylist = useCallback(() => {
        showTextPromptPanel<string>({
            title: t('home.playlists.createPlaylist'),
            placeholder: t('home.playlists.playlistName'),
            maxLength: LOCAL_PLAYLIST_TITLE_MAX_LENGTH,
            onSubmit: async name => {
                try {
                    const id = await playlist.createLocalPlaylist({
                        title: name.trim(),
                    });
                    setFilter('local');
                    return { ok: true, result: id };
                } catch {
                    showToast(t('feedback.operationFailed'), { type: 'error' });
                    return { ok: false };
                }
            },
        });
    }, [t]);

    const tiles = useMemo<Tile[]>(() => {
        const localTiles: Tile[] =
            filter === 'starred'
                ? []
                : local.map(p => ({
                      key: `local:${p.id}`,
                      title: p.title ?? '未命名歌单',
                      subtitle: `${p.musicCount} 首`,
                      artwork: p.artwork,
                      onPress: () =>
                          navigation.navigate('PlaylistDetail', { id: p.id }),
                  }));
        const starredTiles: Tile[] =
            filter === 'local'
                ? []
                : starred.map(p => ({
                      key: `starred:${mediaKey(p)}`,
                      title: p.title ?? '未命名歌单',
                      subtitle: '收藏歌单',
                      artwork: p.artwork,
                      onPress: () => {
                          const ticket = stash(p);
                          navigation.navigate('PluginPlaylistDetail', {
                              ticket,
                          });
                      },
                  }));
        return [...localTiles, ...starredTiles];
    }, [filter, local, navigation, starred]);

    const showCreateTile = filter !== 'starred';

    return (
        <Screen edges={[]} background="background">
            <View style={styles.root}>
                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={[
                        styles.content,
                        { paddingTop: insets.top + 10 },
                    ]}
                    showsVerticalScrollIndicator={false}
                >
                    {/* 顶部：头像 + 问候 + 历史 / 抽屉 */}
                    <View style={styles.topRow}>
                        <Pressable
                            onPress={() =>
                                navigation.dispatch(DrawerActions.openDrawer())
                            }
                            accessibilityRole="button"
                            accessibilityLabel={t('home.a11y.openDrawer')}
                            style={styles.avatar}
                        >
                            <Text style={styles.avatarText}>M</Text>
                        </Pressable>
                        <Text style={styles.greeting}>晚上好</Text>
                        <View style={styles.topActions}>
                            <Pressable
                                onPress={() => navigation.navigate('History')}
                                hitSlop={10}
                                accessibilityRole="button"
                                accessibilityLabel="播放历史"
                            >
                                <SpotifyIcon
                                    name="clock"
                                    size={22}
                                    color={sp.text}
                                />
                            </Pressable>
                        </View>
                    </View>

                    {/* 横向筛选胶囊 */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chips}
                    >
                        {FILTERS.map(item => {
                            const active = item.key === filter;
                            return (
                                <Pressable
                                    key={item.key}
                                    onPress={() => setFilter(item.key)}
                                    style={[
                                        styles.chip,
                                        active && styles.chipActive,
                                    ]}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: active }}
                                >
                                    <Text
                                        style={[
                                            styles.chipText,
                                            active && styles.chipTextActive,
                                        ]}
                                    >
                                        {item.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>

                    <ListeningCapsule />

                    <View style={styles.sectionHead}>
                        <Text style={styles.sectionTitle}>你的音乐库</Text>
                        <Text style={styles.sectionCount}>
                            {tiles.length} 个
                        </Text>
                    </View>

                    <View style={styles.grid}>
                        {showCreateTile ? (
                            <Pressable
                                onPress={createPlaylist}
                                style={[styles.tile, { width: cellWidth }]}
                                accessibilityRole="button"
                                accessibilityLabel={t(
                                    'home.playlists.createPlaylist',
                                )}
                            >
                                <View style={styles.createCover}>
                                    <SpotifyIcon
                                        name="plus"
                                        size={22}
                                        color={sp.textSecondary}
                                    />
                                </View>
                                <View style={styles.tileText}>
                                    <Text
                                        style={styles.tileTitle}
                                        numberOfLines={1}
                                    >
                                        新建歌单
                                    </Text>
                                    <Text
                                        style={styles.tileSub}
                                        numberOfLines={1}
                                    >
                                        从搜索或收藏添加
                                    </Text>
                                </View>
                            </Pressable>
                        ) : null}

                        {tiles.map(tile => (
                            <Pressable
                                key={tile.key}
                                onPress={tile.onPress}
                                style={[styles.tile, { width: cellWidth }]}
                                accessibilityRole="button"
                                accessibilityLabel={tile.title}
                            >
                                <MediaCover
                                    source={tile.artwork}
                                    fallbackIcon="list-music"
                                    size={spLayout.rowHeight}
                                    radius={spLayout.cardRadius}
                                />
                                <View style={styles.tileText}>
                                    <Text
                                        style={styles.tileTitle}
                                        numberOfLines={1}
                                    >
                                        {tile.title}
                                    </Text>
                                    <Text
                                        style={styles.tileSub}
                                        numberOfLines={1}
                                    >
                                        {tile.subtitle}
                                    </Text>
                                </View>
                            </Pressable>
                        ))}
                    </View>

                    {tiles.length === 0 && !showCreateTile ? (
                        <View style={styles.empty}>
                            <UIText color="textSecondary" size="sm">
                                {t('home.playlists.empty')}
                            </UIText>
                        </View>
                    ) : null}

                    <View style={{ height: space['3xl'] }} />
                </ScrollView>

                <MusicBar bottomInset={false} />
                <SpotifyBottomNav active="home" />
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: sp.background,
    },
    scroll: {
        flex: 1,
    },
    content: {
        paddingBottom: 8,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spLayout.gutter,
        gap: 12,
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#535353',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        color: sp.text,
        fontSize: 14,
        fontWeight: '700',
    },
    greeting: {
        flex: 1,
        color: sp.text,
        fontSize: spType.title,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    topActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    chips: {
        paddingHorizontal: spLayout.gutter,
        paddingTop: 14,
        paddingBottom: 16,
        gap: 8,
    },
    chip: {
        height: 32,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: '#2a2a2a',
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipActive: {
        backgroundColor: sp.green,
    },
    chipText: {
        color: sp.text,
        fontSize: 13,
        fontWeight: '600',
    },
    chipTextActive: {
        color: sp.onGreen,
        fontWeight: '700',
    },
    sectionHead: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        paddingHorizontal: spLayout.gutter,
        paddingTop: 24,
        paddingBottom: 10,
    },
    sectionTitle: {
        color: sp.text,
        fontSize: spType.title,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    sectionCount: {
        color: sp.textSecondary,
        fontSize: spType.caption,
        marginBottom: 3,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: spLayout.gutter,
        columnGap: 12,
        rowGap: 8,
    },
    tile: {
        height: spLayout.rowHeight,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#1f1f1f',
        borderRadius: spLayout.cardRadius,
        overflow: 'hidden',
        paddingRight: 10,
    },
    createCover: {
        width: spLayout.rowHeight,
        height: spLayout.rowHeight,
        backgroundColor: '#2a2a2a',
        alignItems: 'center',
        justifyContent: 'center',
    },
    tileText: {
        flex: 1,
        minWidth: 0,
    },
    tileTitle: {
        color: sp.text,
        fontSize: spType.cardTitle - 1,
        fontWeight: '700',
    },
    tileSub: {
        color: sp.textSecondary,
        fontSize: spType.micro,
        marginTop: 2,
    },
    empty: {
        paddingHorizontal: spLayout.gutter,
        paddingVertical: space['2xl'],
        alignItems: 'center',
    },
});
