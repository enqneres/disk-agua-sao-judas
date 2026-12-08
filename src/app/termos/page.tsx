import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Termos de Uso — Disk Água" };

export default function TermosPage() {
  return (
    <LegalPage title="Termos de Uso">
      <h2>1. O serviço</h2>
      <p>O Disk Água oferece uma plataforma para lojistas de água e gás criarem seu cardápio online, receberem e gerenciarem pedidos.</p>

      <h2>2. Teste gratuito</h2>
      <p>Novas lojas têm direito a teste gratuito por <strong>7 dias ou 100 pedidos</strong>, o que ocorrer primeiro. Ao término, o recebimento de novos pedidos é suspenso até a ativação de um plano. Os dados e o acesso ao painel são mantidos.</p>

      <h2>3. Responsabilidades do lojista</h2>
      <ul>
        <li>Manter preços, estoque e horários atualizados e honrar os pedidos recebidos.</li>
        <li>Tratar os dados dos clientes conforme a LGPD e a Política de Privacidade.</li>
        <li>Manter a confidencialidade de suas credenciais de acesso.</li>
      </ul>

      <h2>4. Pagamentos</h2>
      <p>A plataforma não processa pagamentos entre cliente e lojista. Pix, dinheiro e cartão na entrega são combinados diretamente com a loja.</p>

      <h2>5. Uso aceitável</h2>
      <p>É proibido usar o serviço para fins ilícitos, tentar acessar dados de outras lojas ou sobrecarregar a plataforma.</p>

      <h2>6. Alterações e encerramento</h2>
      <p>Podemos atualizar estes termos e encerrar contas que violem as regras. O lojista pode solicitar o encerramento e a exclusão de seus dados a qualquer momento.</p>

      <h2>7. Contato</h2>
      <p>Dúvidas: <strong>[definir canal de suporte]</strong>.</p>
    </LegalPage>
  );
}
