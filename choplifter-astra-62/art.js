// Small sprites use one character per pixel. The empty margin fixes their origins.
function createSprites(scene) {
  const colors = {
    k: '#20252d',
    o: '#605638',
    a: '#9c9458',
    h: '#d5c586',
    g: '#727955',
    G: '#475538',
    w: '#ffdb8e',
    b: '#6794aa',
    B: '#284658',
    l: '#aad9df',
    d: '#393d47',
    s: '#81858b',
    r: '#e49551',
    R: '#9f5345',
    u: '#d8c2a2',
    t: '#658d95',
    p: '#c9d7ca',
    v: '#a7a2c7',
  };
  function sprite(name, rows) {
    const texture = scene.textures.createCanvas(
      name,
      Math.max(...rows.map((s) => s.length)),
      rows.length,
    );
    const c = texture.context;
    rows.forEach((row, y) =>
      [...row].forEach((pixel, x) => {
        if (colors[pixel]) {
          c.fillStyle = colors[pixel];
          c.fillRect(x, y, 1, 1);
        }
      }),
    );
    texture.refresh();
  }
  sprite('side', [
    '                 s                         ',
    '                 d                    kk   ',
    '             khhhhaak                kagk  ',
    '           kkaaggggGGkk             kagGk  ',
    '         khhhhhaahhaaggkk          kaaGk   ',
    '       klllBkbbbBkBBBkGak      kaahraGkk   ',
    '      klllbBkbBBBkBdkkaGhhhhhaaaggGrGk     ',
    '     klbbBBBkBBBBkdddkagggggggGGGkk        ',
    '    khhhaaagggGGGkdddkGGGkkkkkk            ',
    '   kaaaoooggaaaggaaaaGGGk                  ',
    '    kgGGGGoGGGGGooGGGGkk                   ',
    '     kkkkGGGGGGGkkkkk                      ',
    '          ds      ds                       ',
    '    s    sd      sd                        ',
    '     sssssssssssssssss                     ',
  ]);
  sprite('nose', [
    '          s          ',
    '          d          ',
    '       khhhhak       ',
    '      kaaaagggk      ',
    '     kllllklllbk     ',
    '    kllbbbkbBBBlk    ',
    '    klbbbbkBBBBbk    ',
    '    khhaaaaaggggk    ',
    '    kaaaggaaagGGk    ',
    '     kGGooaoGGGk     ',
    '      kGGGGGGGk      ',
    '      sdkkkkkds      ',
    '     ss       ss     ',
    '    sss       sss    ',
    '    ss         ss    ',
  ]);
  for (let n = 0; n < 2; n++)
    sprite('person' + n, [
      '  uu  ',
      '  uu  ',
      n ? ' pp p ' : ' ppp  ',
      n ? 'u pp  ' : 'u pp u',
      '  tt  ',
      n ? '  t t ' : ' t t  ',
      n ? ' kt k ' : ' k kk ',
    ]);
  sprite('tank', [
    '           kk               ',
    '           aa               ',
    '        hhaaao       aaaaaak',
    '      kaaagGGGaaaaaaaGGGGGkk',
    '   khhhaaagggggGGGk         ',
    ' khhaaaaagggggggGGGkkkk     ',
    'kGGGGGGGGoGGGGGooGGGGGGk    ',
    'kdssddssddssddssddssdddk    ',
    ' kdsdddsdddsdddsdddsdk      ',
    '  kkkkkkkkkkkkkkkkkkk       ',
  ]);
  sprite('jet', [
    '         kk                 ',
    '        kssk              sk',
    '       kssskk            ssk',
    '   kbbbhhsssssssssssssssssk ',
    ' kllbbbbssssssvvvvsssssssrw ',
    'khhhhhhhhhhhhhhhsssssssdkk  ',
    '    kkkkkksssssskkkkk       ',
    '           kssssk           ',
    '             ksssk          ',
    '                kk          ',
  ]);
  sprite('mine', [
    '  r   r  ',
    '   ksk   ',
    ' kdvvvdk ',
    'rsbbwbbsr',
    ' kdvvvdk ',
    '   ksk   ',
    '  r   r  ',
  ]);
}
