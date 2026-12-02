import type { AuthUser } from "../../shared/types/domain.js";
import { AuthRepository } from "./auth.repository.js";
import type { UpdateMeInput } from "./auth.schema.js";

export class AuthService {
  constructor(private readonly repository = new AuthRepository()) {}

  async getMe(authUser: AuthUser) {
    let profile = await this.repository.getUser(authUser.uid);
    if (!profile) {
      profile = await this.repository.upsertUser(authUser.uid, {
        role: authUser.role,
        producerId: authUser.producerId,
        email: authUser.email ?? "",
        name: authUser.email?.split("@")[0] ?? "User",
        locale: "ar",
        status: "active"
      });
    }
    const producer = authUser.producerId
      ? await this.repository.getProducerSummary(authUser.producerId)
      : null;

    return {
      uid: profile.uid,
      role: authUser.role,
      producerId: authUser.producerId ?? null,
      name: profile.name,
      email: profile.email,
      locale: profile.locale,
      status: profile.status,
      producer,
      subscription: producer?.subscription ?? null
    };
  }

  async updateMe(authUser: AuthUser, input: UpdateMeInput) {
    const current = await this.repository.getUser(authUser.uid);
    const fcmTokens = new Set<string>(current?.fcmTokens ?? []);
    if (input.fcmToken) fcmTokens.add(input.fcmToken);

    await this.repository.upsertUser(authUser.uid, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.locale !== undefined ? { locale: input.locale } : {}),
      ...(input.fcmToken ? { fcmTokens: Array.from(fcmTokens) } : {})
    });

    return this.getMe(authUser);
  }
}

export const authService = new AuthService();
