import { useLocalSearchParams } from 'expo-router';
import { Panes } from '../../components/panes';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Panes kind="fn" id={id} />;
}
