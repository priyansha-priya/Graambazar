import type { ComponentType, SVGProps } from 'react';
import { TZ_ICON_SHAPES } from './tzIconShapes';

export type TzIconName = keyof typeof TZ_ICON_SHAPES;
type IconProps = Omit<SVGProps<SVGSVGElement>, 'name'>;

/**
 * Tazgo two-colour icon (24 px grid, 2.1 px line). The line follows the text colour; the accent is
 * saffron (`.tz-icon-accent` in tokens.css). Hidden from screen readers unless given an aria-label.
 */
export const TzIcon = ({ name, className = 'h-6 w-6', ...props }: IconProps & { name: TzIconName }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.1}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden={props['aria-label'] ? undefined : true}
    className={`shrink-0 ${className}`}
    {...props}
  >
    {TZ_ICON_SHAPES[name]}
  </svg>
);

/** A Tazgo icon as a component, so it can sit wherever a Lucide icon component is expected. */
export const tzIcon = (name: TzIconName): ComponentType<IconProps> => {
  const Icon = (props: IconProps) => <TzIcon name={name} {...props} />;
  Icon.displayName = `TzIcon(${name})`;
  return Icon;
};

/** Every Tazgo icon as a component: `<Tz.Cart className="h-5 w-5" />`. */
export const Tz = {
  Accessories: tzIcon('accessories'),
  Apparel: tzIcon('apparel'),
  Beverage: tzIcon('beverage'),
  Cart: tzIcon('cart'),
  Categories: tzIcon('categories'),
  Consultation: tzIcon('consultation'),
  Dessert: tzIcon('dessert'),
  Essentials: tzIcon('essentials'),
  Failed: tzIcon('failed'),
  Fashion: tzIcon('fashion'),
  Fast: tzIcon('fast'),
  Food: tzIcon('food'),
  Footwear: tzIcon('footwear'),
  Groceries: tzIcon('groceries'),
  Health: tzIcon('health'),
  History: tzIcon('history'),
  Home: tzIcon('home'),
  Info: tzIcon('info'),
  Location: tzIcon('location'),
  Medicine: tzIcon('medicine'),
  Menu: tzIcon('menu'),
  Notifications: tzIcon('notifications'),
  Offers: tzIcon('offers'),
  Orders: tzIcon('orders'),
  Otc: tzIcon('otc'),
  Package: tzIcon('package'),
  Payment: tzIcon('payment'),
  Pending: tzIcon('pending'),
  PersonalCare: tzIcon('personal-care'),
  Premium: tzIcon('premium'),
  Profile: tzIcon('profile'),
  Restaurant: tzIcon('restaurant'),
  Search: tzIcon('search'),
  Security: tzIcon('security'),
  Settings: tzIcon('settings'),
  Snacks: tzIcon('snacks'),
  Success: tzIcon('success'),
  Support: tzIcon('support'),
  TrackOrder: tzIcon('track-order'),
  Wellness: tzIcon('wellness'),
  Wishlist: tzIcon('wishlist'),
};
