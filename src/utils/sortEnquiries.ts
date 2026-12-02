import type { Enquiry } from '../types';

const toTimestamp = (value?: string | null): number => {
    if (!value) return 0;
    const ms = new Date(value).getTime();
    return Number.isFinite(ms) ? ms : 0;
};

/**
 * Sort candidates so the most recently added or updated record appears first.
 */
export const sortEnquiriesByLatest = (
    enquiries: Enquiry[],
    includeBillingTimestamp = false
): Enquiry[] => {
    return [...enquiries].sort((a, b) => {
        const latestA = Math.max(
            toTimestamp(a.updatedAt),
            toTimestamp(a.createdAt),
            includeBillingTimestamp ? toTimestamp(a.billing?.updatedAt) : 0
        );
        const latestB = Math.max(
            toTimestamp(b.updatedAt),
            toTimestamp(b.createdAt),
            includeBillingTimestamp ? toTimestamp(b.billing?.updatedAt) : 0
        );

        if (latestB !== latestA) {
            return latestB - latestA;
        }

        const createdDiff = toTimestamp(b.createdAt) - toTimestamp(a.createdAt);
        if (createdDiff !== 0) {
            return createdDiff;
        }

        return b.id - a.id;
    });
};
