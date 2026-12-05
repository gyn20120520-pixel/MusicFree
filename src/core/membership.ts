/**
 * Spotify 会员状态（纯本地）
 *
 * 只服务于皮肤：播放页 / 设置页上显示 "Premium"，以及 Premium 介绍页的已开通状态。
 * 不涉及任何真实订阅、支付或账号校验——写进 MMKV 就是一个本地标记，
 * 删掉应用数据即回到免费版。
 *
 * 到期时间同样可改：`expiresAt` 为 null 表示不显示到期日（永久），
 * 小于当前时间是"已过期"，此时页面按免费版展示。
 */
import { atom, getDefaultStore } from 'jotai';

import { getObject, getOrCreateMMKV, setObject } from '@/infra/storage';

export type PlanId = 'free' | 'student' | 'premium' | 'duo' | 'family';

export interface MembershipState {
    plan: PlanId;
    /** 到期时间（毫秒时间戳）；null = 不显示到期日 */
    expiresAt: number | null;
    /** 自动续订：只影响文案（"将于 x 日续订"），不做任何真实续费 */
    autoRenew: boolean;
}

const STORE_ID = 'spotify-membership';
const STATE_KEY = 'state';

const DEFAULT_STATE: MembershipState = {
    plan: 'free',
    expiresAt: null,
    autoRenew: true,
};

const store = getOrCreateMMKV(STORE_ID);
const persisted = getObject<MembershipState>(store, STATE_KEY);

let state: MembershipState = {
    ...DEFAULT_STATE,
    ...(persisted ?? {}),
};

const jotaiStore = getDefaultStore();

export const membershipAtom = atom<MembershipState>(state);

function commit(next: MembershipState): void {
    state = next;
    setObject(store, STATE_KEY, next);
    jotaiStore.set(membershipAtom, next);
}

/** 会员是否生效：免费版或已过期都不算 */
export function isPremiumActive(target: MembershipState = state): boolean {
    if (target.plan === 'free') {
        return false;
    }
    return target.expiresAt === null || target.expiresAt > Date.now();
}

/** 档位的中文名：只用于皮肤文案 */
export const PLAN_LABELS: Record<PlanId, string> = {
    free: '免费版',
    student: 'Student',
    premium: 'Premium',
    duo: 'Premium Duo',
    family: 'Premium Family',
};

/** 把时间戳拆成年月日，交给设置页的行内摘要 */
export function formatExpiry(expiresAt: number | null): string {
    if (expiresAt === null) {
        return '永久';
    }
    const d = new Date(expiresAt);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
}

export const membership = {
    get(): MembershipState {
        return state;
    },

    isActive(): boolean {
        return isPremiumActive(state);
    },

    /** 开通 / 改档位；months 为 null 表示不设到期日 */
    activate(plan: PlanId, months: number | null = 12): void {
        const expiresAt =
            months === null
                ? null
                : Date.now() + months * 30 * 24 * 60 * 60 * 1000;
        commit({ ...state, plan, expiresAt });
    },

    setExpiry(expiresAt: number | null): void {
        commit({
            ...state,
            expiresAt,
            // 只改到期日却仍是免费版时，顺手升到 Premium：这是"偷偷改期限"最常用的一步
            plan:
                state.plan === 'free' && expiresAt !== null
                    ? 'premium'
                    : state.plan,
        });
    },

    setAutoRenew(autoRenew: boolean): void {
        commit({ ...state, autoRenew });
    },

    reset(): void {
        commit({ ...DEFAULT_STATE });
    },
};
