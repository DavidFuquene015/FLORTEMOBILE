import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import type { Profile } from '../types/profile';

export type SocialIconName = ComponentProps<typeof Ionicons>['name'];

export type SocialLinkItem = { key: string; url: string; icon: SocialIconName };

export function normalizeUrlForApi(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

export function buildProfileSocialItems(p: Profile): SocialLinkItem[] {
  const out: SocialLinkItem[] = [];
  if (p.instagramUrl?.trim()) out.push({ key: 'ig', url: p.instagramUrl.trim(), icon: 'logo-instagram' });
  if (p.githubUrl?.trim()) out.push({ key: 'gh', url: p.githubUrl.trim(), icon: 'logo-github' });
  if (p.linkedinUrl?.trim()) out.push({ key: 'li', url: p.linkedinUrl.trim(), icon: 'logo-linkedin' });
  if (p.facebookUrl?.trim()) out.push({ key: 'fb', url: p.facebookUrl.trim(), icon: 'logo-facebook' });
  if (p.xUrl?.trim()) out.push({ key: 'x', url: p.xUrl.trim(), icon: 'logo-twitter' });
  if (p.contactEmail?.trim()) out.push({ key: 'mail', url: `mailto:${p.contactEmail.trim()}`, icon: 'mail-outline' });
  return out;
}
