import { useRouter } from 'expo-router';

import { Apresentacao } from '../../components/tutorial/Apresentacao';

/** "Ver o tutorial", aberto pelo Perfil: a mesma apresentação da conta nova. */
export default function TelaApresentacao() {
  const router = useRouter();
  return <Apresentacao onFim={() => router.back()} />;
}
