import { Router as WouterRouter, Route, Switch } from "wouter";
import Portfolio from "@/pages/Portfolio";

function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <Switch>
        <Route path="/" component={Portfolio} />
        <Route path="*" component={Portfolio} />
      </Switch>
    </WouterRouter>
  );
}

export default App;
