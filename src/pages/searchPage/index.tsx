/**
 * 搜索页（按 Spotify 真机截图复刻）
 *
 * 顶部：圆形头像 + "搜索" 大标题 + 右上相机；
 * 下方：纯白搜索框（黑字），空态是「浏览全部」彩色分类卡 + 「发现新内容」横滑卡；
 * 提交后仍是原来的结果列表（SearchResultsPane），功能一行没动。
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useAtom } from 'jotai';
import { useCallback, useEffect } from 'react';
import {
    Keyboard,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { SpotifyBottomNav } from '@/components/spotify/BottomNav';
import { SpotifyIcon } from '@/components/spotifyIcons';
import { useT } from '@/i18n';
import { MusicBar } from '@/widgets/MusicBar';

import { SearchHistorySection } from './components/SearchHistorySection';
import { SearchResultsPane } from './components/SearchResultsPane';
import { addSearchHistory } from './lib/history';
import { draftQueryAtom, phaseAtom, submittedQueryAtom } from './store';

const CATEGORIES: { name: string; color: string; angle: number }[] = [
    { name: '音乐', color: '#E0335E', angle: 22 },
    { name: '播客', color: '#0F6B5C', angle: -14 },
    { name: '有声书', color: '#1B2A5B', angle: 16 },
    { name: '现场活动', color: '#7B2FBF', angle: -20 },
    { name: '为你打造', color: '#8B6BB1', angle: 12 },
];

const DISCOVER: { title: string; colors: [string, string] }[] = [
    { title: '为你推荐', colors: ['#7A2E2E', '#2A1010'] },
    { title: '#clean girl', colors: ['#2E5A6B', '#101E2A'] },
    { title: '#sad', colors: ['#4A4A4A', '#141414'] },
];

/** 搜索页 */
export default function SearchPage() {
    const t = useT();
    const [draftQuery, setDraftQuery] = useAtom(draftQueryAtom);
    const [phase, setPhase] = useAtom(phaseAtom);
    const [submittedQuery, setSubmittedQuery] = useAtom(submittedQueryAtom);

    // 页面卸载时重置会话态，下次进入从空编辑态开始
    useEffect(
        () => () => {
            setDraftQuery('');
            setPhase('editing');
            setSubmittedQuery('');
        },
        [setDraftQuery, setPhase, setSubmittedQuery],
    );

    const submit = useCallback(
        (raw: string) => {
            const q = raw.trim();
            if (!q) {
                return;
            }
            addSearchHistory(q);
            setDraftQuery(q);
            setSubmittedQuery(q);
            setPhase('result');
            Keyboard.dismiss();
        },
        [setDraftQuery, setSubmittedQuery, setPhase],
    );

    return (
        <Screen edges={['bottom']}>
            <View style={styles.header}>
                <View style={styles.avatar}>
                    <SpotifyIcon name="spotify" size={17} color="#0A0A0A" />
                </View>
                <Text style={styles.headerTitle}>搜索</Text>
                <View style={styles.headerGap} />
                <Pressable
                    style={styles.headerBtn}
                    accessibilityRole="button"
                    accessibilityLabel="识别歌曲"
                    onPress={() => {
                        setPhase('editing');
                        Keyboard.dismiss();
                    }}
                >
                    <SpotifyIcon name="camera" size={23} color="#FFFFFF" />
                </Pressable>
            </View>

            <View style={styles.searchWrap}>
                <SpotifyIcon name="search" size={20} color="#121212" />
                <TextInput
                    value={draftQuery}
                    onChangeText={setDraftQuery}
                    onFocus={() => setPhase('editing')}
                    onSubmitEditing={() => submit(draftQuery)}
                    returnKeyType="search"
                    placeholder={t('search.prompt')}
                    placeholderTextColor="#6A6A6A"
                    style={styles.searchInput}
                    accessibilityLabel={t('search.a11y.searchField')}
                />
                {draftQuery.length > 0 ? (
                    <Pressable
                        onPress={() => {
                            setDraftQuery('');
                            setPhase('editing');
                        }}
                        hitSlop={8}
                        accessibilityLabel="清空"
                    >
                        <SpotifyIcon name="close" size={18} color="#121212" />
                    </Pressable>
                ) : null}
            </View>

            {phase === 'editing' ? (
                <ScrollView
                    contentContainerStyle={styles.browseContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.grid}>
                        {CATEGORIES.map(cat => (
                            <Pressable
                                key={cat.name}
                                style={[
                                    styles.catCard,
                                    { backgroundColor: cat.color },
                                ]}
                                onPress={() => submit(cat.name)}
                            >
                                <Text style={styles.catName}>{cat.name}</Text>
                                <View
                                    style={[
                                        styles.catArt,
                                        {
                                            transform: [
                                                { rotate: `${cat.angle}deg` },
                                            ],
                                        },
                                    ]}
                                />
                            </Pressable>
                        ))}
                    </View>

                    <Text style={styles.sectionTitle}>发现新内容</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.discoverRow}
                    >
                        {DISCOVER.map(item => (
                            <Pressable
                                key={item.title}
                                onPress={() => submit(item.title)}
                                style={styles.discoverCard}
                            >
                                <LinearGradient
                                    colors={item.colors}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={styles.discoverFill}
                                />
                                <Text style={styles.discoverText}>
                                    {item.title}
                                </Text>
                            </Pressable>
                        ))}
                    </ScrollView>

                    <SearchHistorySection onPick={submit} />
                </ScrollView>
            ) : (
                <SearchResultsPane query={submittedQuery} />
            )}

            <MusicBar bottomInset={false} />
            <SpotifyBottomNav active="search" />
        </Screen>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 12,
        gap: 12,
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#B3B3B3',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    headerTitle: {
        color: '#FFFFFF',
        fontSize: 28,
        fontWeight: '800',
        letterSpacing: -0.8,
    },
    headerGap: {
        flex: 1,
    },
    headerBtn: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchWrap: {
        marginHorizontal: 16,
        marginBottom: 16,
        height: 48,
        borderRadius: 8,
        backgroundColor: '#FFFFFF',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        color: '#121212',
        fontSize: 15,
        fontWeight: '500',
        padding: 0,
    },
    browseContent: {
        paddingBottom: 24,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 16,
        gap: 10,
    },
    catCard: {
        width: '48.4%',
        height: 88,
        borderRadius: 8,
        padding: 12,
        overflow: 'hidden',
    },
    catName: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    catArt: {
        position: 'absolute',
        right: -14,
        bottom: -18,
        width: 62,
        height: 62,
        borderRadius: 4,
        backgroundColor: 'rgba(0,0,0,0.30)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
    },
    sectionTitle: {
        color: '#FFFFFF',
        fontSize: 21,
        fontWeight: '800',
        letterSpacing: -0.5,
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 12,
    },
    discoverRow: {
        paddingHorizontal: 16,
        gap: 12,
    },
    discoverCard: {
        width: 168,
        height: 208,
        borderRadius: 8,
        overflow: 'hidden',
        justifyContent: 'flex-end',
        padding: 12,
    },
    discoverFill: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    discoverText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: -0.2,
    },
    // 分类卡两列：最后一张独占时不要拉伸成整行
    lastCategory: {
        width: '48.4%',
    },
});
