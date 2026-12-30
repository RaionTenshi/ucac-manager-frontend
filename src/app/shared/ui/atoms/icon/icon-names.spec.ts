import iconsFile from '../../../../../../public/icons.svg' with { loader: 'text' };
import { ICON_NAMES } from './icon-names';

describe('ICON_NAMES', () => {
  it('should list exactly the drawings of public/icons.svg', () => {
    const drawings = [...iconsFile.matchAll(/<symbol id="([^"]+)"/g)].map((match) => match[1]);
    expect(drawings).toEqual([...ICON_NAMES]);
  });
});
