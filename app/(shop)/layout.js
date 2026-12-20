import LiffProvider from '@/components/LiffProvider';
import CartProvider from '@/components/CartProvider';

export default function ShopLayout({ children }) {
  return (
    <LiffProvider>
      <CartProvider>
        <div className="mx-auto min-h-dvh max-w-md bg-cream pb-28">{children}</div>
      </CartProvider>
    </LiffProvider>
  );
}
