import { createRootRoute, createRoute, Outlet } from "@tanstack/react-router";
import Documents from "./pages/Documents";
import EditDocument from "./pages/EditDocument";

export default function getRouteTree(){
const rootRoute = createRootRoute({ component: () => <Outlet /> });

const documentListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Documents,
});

const documentCollabRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/documents/$docId",
  component: EditDocument,
});

return rootRoute.addChildren([documentListRoute, documentCollabRoute]);
}
