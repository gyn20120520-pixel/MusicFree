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
    Image,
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

// 分类卡与发现卡的照片：真实封面（iTunes 抓取的专辑 / 播客 / 有声书封面），
// 正版这几张卡就是「纯色底 + 斜置真实照片」，用色块代替一眼能看出是假的。
const ART = {
    music: require('../../assets/spotify/cover00.jpg'),
    podcast: require('../../assets/spotify/podcast01.jpg'),
    book: require('../../assets/spotify/book01.jpg'),
    live: require('../../assets/spotify/live01.jpg'),
    made: require('../../assets/spotify/portrait02.jpg'),
    reco: require('../../assets/spotify/portrait01.jpg'),
    clean: require('../../assets/spotify/portrait02.jpg'),
    sad: require('../../assets/spotify/cover06.jpg'),
} as const;

const CATEGORIES: {
    name: string;
    color: string;
    angle: number;
    art: number;
}[] = [
    { name: '音乐', color: '#E0335E', angle: 22, art: ART.music },
    { name: '播客', color: '#0F6B5C', angle: -14, art: ART.podcast },
    { name: '有声书', color: '#1B2A5B', angle: 16, art: ART.book },
    { name: '现场活动', color: '#7B2FBF', angle: -20, art: ART.live },
    { name: '为你打造', color: '#8B6BB1', angle: 12, art: ART.made },
];

const DISCOVER: { title: string; colors: [string, string]; art: number }[] = [
    { title: '为你推荐', colors: ['#7A2E2E', '#20100F'], art: ART.reco },
    { title: '#clean girl', colors: ['#2E5A6B', '#101E2A'], art: ART.clean },
    { title: '#sad', colors: ['#4A4A4A', '#141414'], art: ART.sad },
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
                                {/* 斜置的真实照片：右下半出界，靠卡片 overflow 裁切 */}
                                <Image
                                    source={cat.art}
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
                                <Image
                                    source={item.art}
                                    style={styles.discoverFill}
                                    resizeMode="cover"
                                />
                                <LinearGradient
                                    colors={['transparent', 'rgba(0,0,0,0.72)']}
                                    start={{ x: 0.5, y: 0.45 }}
                                    end={{ x: 0.5, y: 1 }}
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
        right: -16,
        bottom: -20,
        width: 96,
        height: 96,
        borderRadius: 3,
        backgroundColor: 'rgba(0,0,0,0.18)',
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
