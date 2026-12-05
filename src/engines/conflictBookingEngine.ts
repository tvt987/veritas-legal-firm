export type PartnerApiId = 'partner-quan' | 'partner-vy' | 'partner-khang' | 'partner-linh';
export type PracticeApiId =
  | 'ma-due-diligence'
  | 'tech-ip'
  | 'labor-compliance'
  | 'cross-border-tax';
export type TimeSlotApi = '09:00' | '10:30' | '14:00' | '15:30' | '17:00';
export type ConfidentialityApi = 'standard-privilege' | 'board-sensitive';

export type ConflictErrorCode =
  | 'PAYLOAD_MISMATCH'
  | 'CONFLICT_OF_INTEREST'
  | 'SLOT_ALREADY_LOCKED';

export interface ConsultationBookPayload {
  partner_id: PartnerApiId;
  practice_area_id: PracticeApiId;
  date_iso: string;
  time_slot: TimeSlotApi;
  client_name: string;
  client_email: string;
  organization: string;
  opposing_party: string | null;
  confidentiality?: ConfidentialityApi;
  matter_summary?: string;
}

export interface ConsultationBookRecord {
  matter_code: string;
  idempotency_key: string;
  idempotent_replay: boolean;
  conflict_check_status: 'CLEARED';
  slot_key: string;
  partner_id: PartnerApiId;
  partner_name: string;
  practice_area_id: PracticeApiId;
  date_iso: string;
  time_slot: TimeSlotApi;
  client_name: string;
  client_email: string;
  organization: string;
  opposing_party: string | null;
  confidentiality: ConfidentialityApi;
  booked_at_iso: string;
}

export type ConsultationBookOutcome =
  | {
      ok: true;
      status_code: 200 | 201;
      record: ConsultationBookRecord;
    }
  | {
      ok: false;
      status_code: 409;
      detail: {
        code: ConflictErrorCode;
        message: string;
        statute?: string;
        slot_key?: string;
      };
    };

export const PARTNER_API_NAMES: Record<PartnerApiId, string> = {
  'partner-quan': 'Ls. Nguyen Minh Quan (HCMC BAR #4812)',
  'partner-vy': 'Ls. Tran Thao Vy (HCMC BAR #5390)',
  'partner-khang': 'Ls. Le Hoang Khang (VIAC ARBITRATOR #219)',
  'partner-linh': 'Ls. Pham Ngoc Linh (HCMC BAR #6104)',
};

export const SEED_REPRESENTED_CLIENTS = [
  'apex meridian ventures',
  'saigon fintech holdings',
  'pacific retail group',
  'vinacloud infrastructure',
] as const;

const CORPORATE_SUFFIXES = new Set([
  'jsc',
  'ltd',
  'llc',
  'co',
  'corp',
  'corporation',
  'inc',
  'pte',
  'group',
]);

// Pure zero-dependency FIPS 180-4 SHA-256 (synchronous, UTF-8 exact)
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Hex(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const bitLen = bytes.length * 8;
  const totalLen = (((bytes.length + 8) >> 6) + 1) * 64;
  const padded = new Uint8Array(totalLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(totalLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = dv.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

export function normalizeLegalEntity(name: string): string {
  const cleaned = Array.from(name)
    .map((ch) => (/[\p{L}\p{N}\s]/u.test(ch) ? ch.toLowerCase() : ' '))
    .join('');
  const allTokens = cleaned.split(/\s+/).filter(Boolean);
  const filtered = allTokens.filter((t) => !CORPORATE_SUFFIXES.has(t));
  return filtered.length > 0 ? filtered.join(' ') : allTokens.join(' ');
}

function canonicalPayloadHash(payload: ConsultationBookPayload): string {
  const normalizedObj: Record<string, string | null> = {
    client_email: payload.client_email.trim(),
    client_name: payload.client_name.trim(),
    confidentiality: payload.confidentiality ?? 'standard-privilege',
    date_iso: payload.date_iso.trim(),
    matter_summary: (payload.matter_summary ?? '').trim(),
    opposing_party:
      payload.opposing_party !== null && payload.opposing_party !== undefined && payload.opposing_party.trim() !== ''
        ? payload.opposing_party.trim()
        : null,
    organization: payload.organization.trim(),
    partner_id: payload.partner_id,
    practice_area_id: payload.practice_area_id,
    time_slot: payload.time_slot,
  };
  const keys = Object.keys(normalizedObj).sort();
  const pairs = keys.map((k) => `${JSON.stringify(k)}:${JSON.stringify(normalizedObj[k])}`);
  return sha256Hex(`{${pairs.join(',')}}`);
}

export class ConsultationRegistryEngine {
  private idempotencyIndex = new Map<string, { hash: string; record: ConsultationBookRecord }>();
  private lockedSlots = new Map<string, string>();
  private representedEntities = new Set<string>(
    SEED_REPRESENTED_CLIENTS.map((c) => normalizeLegalEntity(c)),
  );
  private adverseEntities = new Set<string>();

  public reset(): void {
    this.idempotencyIndex.clear();
    this.lockedSlots.clear();
    this.representedEntities = new Set(
      SEED_REPRESENTED_CLIENTS.map((c) => normalizeLegalEntity(c)),
    );
    this.adverseEntities.clear();
  }

  public getLockedSlotCount(): number {
    return this.lockedSlots.size;
  }

  private hasConflict(
    organization: string,
    opposingParty: string | null,
  ): { conflict: boolean; reason: string } {
    const normOrg = normalizeLegalEntity(organization);
    const normOpp = opposingParty ? normalizeLegalEntity(opposingParty) : '';

    if (normOpp) {
      if (normOpp === normOrg) {
        return {
          conflict: true,
          reason: 'Client organization cannot be identical to opposing party.',
        };
      }
      for (const activeClient of this.representedEntities) {
        if (activeClient && (normOpp.includes(activeClient) || activeClient.includes(normOpp))) {
          return {
            conflict: true,
            reason: `Opposing party '${opposingParty}' conflicts with an active Veritas represented client under Vietnam Law on Lawyers Art. 9.1(a).`,
          };
        }
      }
    }

    for (const adverse of this.adverseEntities) {
      if (adverse && (normOrg.includes(adverse) || adverse.includes(normOrg))) {
        return {
          conflict: true,
          reason: `Organization '${organization}' is registered as an adverse party on an existing Veritas chambers mandate.`,
        };
      }
    }

    return { conflict: false, reason: '' };
  }

  public book(
    idempotencyKey: string,
    rawPayload: ConsultationBookPayload,
    nowIso = '2026-12-05T10:00:00+00:00',
  ): ConsultationBookOutcome {
    const key = idempotencyKey.trim();
    const payload: ConsultationBookPayload = {
      ...rawPayload,
      client_name: rawPayload.client_name.trim(),
      client_email: rawPayload.client_email.trim(),
      organization: rawPayload.organization.trim(),
      date_iso: rawPayload.date_iso.trim(),
      opposing_party:
        rawPayload.opposing_party && rawPayload.opposing_party.trim() !== ''
          ? rawPayload.opposing_party.trim()
          : null,
      confidentiality: rawPayload.confidentiality ?? 'standard-privilege',
      matter_summary: (rawPayload.matter_summary ?? '').trim(),
    };

    const payloadHash = canonicalPayloadHash(payload);
    const slotKey = `${payload.partner_id}::${payload.date_iso}::${payload.time_slot}`;

    // 1. Idempotency lookup
    const existing = this.idempotencyIndex.get(key);
    if (existing) {
      if (existing.hash !== payloadHash) {
        return {
          ok: false,
          status_code: 409,
          detail: {
            code: 'PAYLOAD_MISMATCH',
            message:
              'Idempotency-Key was already used with a different booking payload. Generate a fresh Idempotency-Key for distinct consultation requests.',
          },
        };
      }
      return {
        ok: true,
        status_code: 200,
        record: {
          ...existing.record,
          idempotent_replay: true,
        },
      };
    }

    // 2. Conflict-of-interest check
    const conflictCheck = this.hasConflict(payload.organization, payload.opposing_party);
    if (conflictCheck.conflict) {
      return {
        ok: false,
        status_code: 409,
        detail: {
          code: 'CONFLICT_OF_INTEREST',
          message: conflictCheck.reason,
          statute: 'Vietnam Law on Lawyers Art. 9.1(a)',
        },
      };
    }

    // 3. Exclusive slot lock check
    if (this.lockedSlots.has(slotKey)) {
      return {
        ok: false,
        status_code: 409,
        detail: {
          code: 'SLOT_ALREADY_LOCKED',
          message: `Partner window ${slotKey} is already reserved by another confidential matter. Select an alternate open time slot.`,
          slot_key: slotKey,
        },
      };
    }

    // 4. Atomic booking commit
    const digestNum = Number.parseInt(sha256Hex(`${slotKey}:${key}`).slice(0, 8), 16);
    const year = payload.date_iso.slice(0, 4) || '2026';
    const matterCode = `VRT-${year}-${1000 + (digestNum % 9000)}`;

    const record: ConsultationBookRecord = {
      matter_code: matterCode,
      idempotency_key: key,
      idempotent_replay: false,
      conflict_check_status: 'CLEARED',
      slot_key: slotKey,
      partner_id: payload.partner_id,
      partner_name: PARTNER_API_NAMES[payload.partner_id],
      practice_area_id: payload.practice_area_id,
      date_iso: payload.date_iso,
      time_slot: payload.time_slot,
      client_name: payload.client_name,
      client_email: payload.client_email,
      organization: payload.organization,
      opposing_party: payload.opposing_party,
      confidentiality: payload.confidentiality ?? 'standard-privilege',
      booked_at_iso: nowIso,
    };

    this.idempotencyIndex.set(key, { hash: payloadHash, record });
    this.lockedSlots.set(slotKey, matterCode);
    this.representedEntities.add(normalizeLegalEntity(payload.organization));
    if (payload.opposing_party) {
      this.adverseEntities.add(normalizeLegalEntity(payload.opposing_party));
    }

    return {
      ok: true,
      status_code: 201,
      record,
    };
  }
}
