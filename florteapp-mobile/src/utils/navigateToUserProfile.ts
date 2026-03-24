/**
 * Sube por los navigators padre hasta encontrar la pila raíz que declare `UserProfile`
 * (misma idea que en Home, pero con stacks anidados en Comunidades).
 */
export function navigateToUserProfile(
  navigation: { getParent?: () => unknown; getState?: () => { routeNames?: string[] } },
  userId: string
): void {
  let nav: any = navigation;
  for (let i = 0; i < 8; i++) {
    const names = nav?.getState?.()?.routeNames;
    if (Array.isArray(names) && names.includes('UserProfile')) {
      nav.navigate('UserProfile', { userId });
      return;
    }
    nav = nav?.getParent?.();
    if (!nav) break;
  }
}
