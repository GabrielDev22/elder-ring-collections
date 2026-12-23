import { describe, expect, it } from 'vitest';
import {
  canonicalRegion,
  cleanPlaces,
  cleanText,
  locationCandidates,
  nameKey,
  normalizeResource,
  toNumber,
} from './normalize';
import { isAllowedImageUrl } from './upstream';

describe('toNumber', () => {
  it('reads thousands separators and approximate values from the API', () => {
    expect(toNumber('25,376')).toBe(25376);
    expect(toNumber('10.000')).toBe(10000);
    expect(toNumber('≈4372')).toBe(4372);
    expect(toNumber(' 120 ')).toBe(120);
  });

  it('reads decimals', () => {
    expect(toNumber('3.5')).toBe(3.5);
    expect(toNumber('0,7')).toBe(0.7);
  });

  it('returns null for unknown or non-numeric values', () => {
    expect(toNumber('???')).toBeNull();
    expect(toNumber('Phy120')).toBeNull();
    expect(toNumber(Number.NaN)).toBeNull();
    expect(toNumber(undefined)).toBeNull();
  });
});

describe('cleanText', () => {
  it('strips HTML debris and fixes glued sentences', () => {
    expect(cleanText('<span e-color="">Magic</span>   damage')).toBe('Magic damage');
    expect(cleanText('It burns.The flames rise')).toBe('It burns. The flames rise');
  });

  it('treats placeholders as missing', () => {
    for (const empty of ['-', '---', 'None', 'n/a', '???', '   ', 42]) expect(cleanText(empty)).toBeNull();
  });
});

describe('regions and names', () => {
  it('fixes the API typos in region names', () => {
    expect(canonicalRegion('Liunia of the Lakes')).toBe('Liurnia of the Lakes');
    expect(canonicalRegion('Altus Pleateau')).toBe('Altus Plateau');
    expect(canonicalRegion('Some New Place')).toBe('Some New Place');
  });

  it('compares names ignoring case, accents, punctuation and the "evergoal" typo', () => {
    expect(nameKey("Godrick's Évergoal")).toBe(nameKey('godricks evergaol'));
  });

  it('splits free-form location text into candidates', () => {
    expect(locationCandidates('Groveside Cave, Dragonbarrow Cave')).toEqual(['Groveside Cave', 'Dragonbarrow Cave']);
    expect(locationCandidates('Spiritcaller Cave in Mountaintops')).toEqual(['Spiritcaller Cave', 'Mountaintops']);
    expect(locationCandidates(null)).toEqual([]);
  });
});

describe('cleanPlaces', () => {
  it('tidies the separators of place lists', () => {
    expect(cleanPlaces('Stormhill Evergaol,, Stormveil Castle,, Auriza Hero\x27s Grave')).toBe(
      "Stormhill Evergaol, Stormveil Castle, Auriza Hero's Grave",
    );
    expect(cleanPlaces('Tombsward Catacombs, Black Knife Catacombs,Caelid Catacombs, ')).toBe(
      'Tombsward Catacombs, Black Knife Catacombs, Caelid Catacombs',
    );
    expect(cleanPlaces('Leyndell, Ashen Capital.')).toBe('Leyndell, Ashen Capital');
    expect(cleanPlaces("Road's End CatacombsSpiritcaller's Cave")).toBe("Road's End Catacombs, Spiritcaller's Cave");
    expect(cleanPlaces('Mt. Gelmir')).toBe('Mt. Gelmir');
    expect(cleanPlaces(' , ')).toBeNull();
  });
});

describe('normalizeResource', () => {
  const boss = (id: string, name: string, location: string, description = 'A foe.') => ({
    id,
    name,
    image: `https://eldenring.fanapis.com/images/bosses/${id}.png`,
    region: 'Caelid',
    location,
    description,
    drops: [],
    healthPoints: '???',
  });

  it('drops records that repeat another one under a new id', () => {
    const entries = normalizeResource('bosses', [
      boss('aaaaaaaaaaaaaaaaaaaa', 'Imp', 'Somewhere'),
      boss('bbbbbbbbbbbbbbbbbbbb', 'imp ', 'Somewhere', 'A  foe.'),
    ]);
    expect(entries.map((e) => e.id)).toEqual(['aaaaaaaaaaaaaaaaaaaa']);
  });

  it('keeps same-name records that describe different encounters', () => {
    const entries = normalizeResource('bosses', [
      boss('aaaaaaaaaaaaaaaaaaaa', 'Godskin Apostle', "Spiritcaller's Cave"),
      boss('bbbbbbbbbbbbbbbbbbbb', 'Godskin Apostle', 'Altus Plateau'),
    ]);
    expect(entries).toHaveLength(2);
  });
});

describe('isAllowedImageUrl (image proxy allowlist)', () => {
  it('only accepts https images on the upstream host', () => {
    expect(isAllowedImageUrl('https://eldenring.fanapis.com/images/bosses/abc.png')).toBe(true);
    expect(isAllowedImageUrl('http://eldenring.fanapis.com/images/bosses/abc.png')).toBe(false);
    expect(isAllowedImageUrl('https://evil.test/images/abc.png')).toBe(false);
    expect(isAllowedImageUrl('https://eldenring.fanapis.com/api/bosses')).toBe(false);
    expect(isAllowedImageUrl('https://eldenring.fanapis.com/images/a.png?x=1')).toBe(false);
    expect(isAllowedImageUrl('https://user:pass@eldenring.fanapis.com/images/a.png')).toBe(false);
    expect(isAllowedImageUrl('https://eldenring.fanapis.com.evil.test/images/a.png')).toBe(false);
  });
});
