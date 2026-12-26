import LiffProvider from '@/components/LiffProvider';
import ProfileProvider from '@/components/ProfileProvider';
import CartProvider from '@/components/CartProvider';

export default function ShopLayout({ children }) {
  return (
    <LiffProvider>
      <ProfileProvider>
        <CartProvider>
          <div className="mx-auto min-h-dvh max-w-md bg-cream pb-28">{children}</div>
        </CartProvider>
      </ProfileProvider>
    </LiffProvider>
  );
}
