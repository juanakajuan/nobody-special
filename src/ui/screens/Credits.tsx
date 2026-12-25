import { Head } from '../bits';
import { Scope } from '../nav';

const ROWS: readonly (readonly [string, string, string?])[] = [
  ['Drawn with', 'three.js', 'Every figure, street and shot is built in code.'],
  ['Paperwork', 'Preact'],
  ['Signs and forms', 'Overpass and Overpass Mono', 'Delve Withrington and Red Hat. SIL Open Font License.'],
  ['Handwriting', 'Shantell Sans', 'Shantell Martin and Arrow Type. SIL Open Font License.'],
  ['Sound', 'Sound effects by ElevenLabs, elevenlabs.io'],
  ['Build', __BUILD__],
];
export function Credits({ onBack }: { onBack: () => void }) {
  return (
    <Scope class="page" label="Credits" back={onBack}>
      <Head title="Credits" onBack={onBack} />
      <section class="sheet credits" data-scroll>
        <span class="tape" />
        <h2>Nobody Special was made with</h2>
        <dl>{ROWS.map(([k, v, note]) => <div key={k}><dt>{k}</dt><dd>{v}{note && <small>{note}</small>}</dd></div>)}</dl>
        <p class="hand">For everyone who has work in the morning.</p>
      </section>
    </Scope>
  );
}
