import { Outlet, Route, Routes } from "react-router";
import { TabBar } from "./ui/TabBar";
import { useStockRows } from "./data/stockRows";
import Overview from "./screens/Overview";
import Money from "./screens/Money";
import Stock from "./screens/Stock";
import StockCount from "./screens/StockCount";
import Purchase from "./screens/Purchase";
import ReceiptReview from "./screens/ReceiptReview";
import ManualPurchase from "./screens/ManualPurchase";
import Settings from "./screens/Settings";
import Debts from "./screens/Debts";
import DebtorDetail from "./screens/DebtorDetail";
import { Placeholder } from "./screens/Placeholder";
import Home from "./screens/Home";
import CartHome from "./screens/CartHome";

function Layout() {
  const { rows } = useStockRows();
  const red = rows.filter((r) => r.status === "red").length;
  return (
    <div className="mx-auto min-h-dvh max-w-[480px] pb-[calc(4rem+env(safe-area-inset-bottom)+16px)]">
      <main>
        <Outlet />
      </main>
      <TabBar badge={red} />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route index element={<CartHome />} />
      <Route path="noi" element={<Home />} />
      <Route element={<Layout />}>
        <Route path="tong-quan" element={<Overview />} />
        <Route path="tien" element={<Money />} />
        <Route path="kho" element={<Stock />} />
        <Route path="kho/dem" element={<StockCount />} />
        <Route path="nhap" element={<Purchase />} />
        <Route path="nhap/soat" element={<ReceiptReview />} />
        <Route path="nhap/tay" element={<ManualPurchase />} />
        <Route path="no" element={<Debts />} />
        <Route path="no/:id" element={<DebtorDetail />} />
        <Route path="cai-dat" element={<Settings />} />
        <Route path="*" element={<Placeholder title="Không tìm thấy trang" task={1} showBack />} />
      </Route>
    </Routes>
  );
}
