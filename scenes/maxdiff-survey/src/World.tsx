import { target, useDemo } from '@portfolio/demo-engine/react';
import { AppWindow } from '@portfolio/demo-kit';
import { QuestionScreen, SurveyPage, WelcomeScreen } from '@portfolio/ui-maxdiff';
import { ASIDE, PAGE, REST, WORLD } from './script.ts';
import { surveyAt } from './state.ts';

/** The survey's page: the welcome card, then the question it starts on. The window clips the page to its height. */
export function World() {
  const { t, hovered } = useDemo();
  const state = surveyAt(t);
  return (
    <div className="mds-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <span {...target('rest')} className="mds-rest" style={{ left: REST.x, top: REST.y }} />
      <span {...target('aside')} className="mds-rest" style={{ left: ASIDE.x, top: ASIDE.y }} />
      <AppWindow style={{ left: PAGE.x, top: PAGE.y, width: PAGE.width, height: state.height }}>
        <SurveyPage style={{ left: 0, top: 0, width: PAGE.width, height: PAGE.height }}>
          {state.question && state.welcome < 1 && <QuestionScreen {...state.question} hovered={hovered} style={{ opacity: 1 - state.welcome }} />}
          {state.welcome > 0 && <WelcomeScreen hovered={hovered} style={{ opacity: state.welcome }} />}
        </SurveyPage>
      </AppWindow>
    </div>
  );
}
