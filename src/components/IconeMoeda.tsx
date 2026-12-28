import { Image } from 'expo-image';

interface IconeMoedaProps {
  tamanho?: number;
}

/** Moeda do Foque: um biscoito de peixe. Decorativo: o texto ao lado já diz a quantidade. */
export function IconeMoeda({ tamanho = 22 }: IconeMoedaProps) {
  return (
    <Image
      source={require('../../assets/moeda/biscoito.png')}
      style={{ width: tamanho, height: tamanho }}
      contentFit="contain"
      accessible={false}
    />
  );
}
