import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Política de Privacidade — Disk Água" };

export default function PrivacidadePage() {
  return (
    <LegalPage title="Política de Privacidade">
      <p>Esta política explica como tratamos dados pessoais, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD).</p>

      <h2>1. Papéis</h2>
      <p>
        O <strong>lojista</strong> (dono da loja) é o <strong>controlador</strong> dos dados de seus clientes finais.
        A plataforma Disk Água atua como <strong>operadora</strong>, tratando esses dados apenas para viabilizar o serviço.
        Em relação aos dados de cadastro do lojista, a plataforma é a controladora.
      </p>

      <h2>2. Dados que coletamos</h2>
      <ul>
        <li><strong>Lojista:</strong> nome, e-mail, telefone/WhatsApp da loja e senha (armazenada de forma criptografada pelo provedor de autenticação).</li>
        <li><strong>Cliente final (ao pedir):</strong> nome, telefone, endereço de entrega, forma de pagamento e observações do pedido.</li>
        <li><strong>Dados técnicos e de campanha:</strong> origem do acesso (UTMs) apenas no cadastro do lojista, para medir campanhas.</li>
      </ul>

      <h2>3. Finalidades e bases legais</h2>
      <ul>
        <li>Executar o pedido e a entrega (execução de contrato).</li>
        <li>Criar e manter a conta do lojista (execução de contrato).</li>
        <li>Segurança e prevenção a fraudes e abusos (legítimo interesse).</li>
        <li>Comunicações sobre o serviço e, quando aplicável, marketing mediante consentimento.</li>
      </ul>

      <h2>4. Compartilhamento</h2>
      <p>Os dados do pedido são visíveis ao lojista da loja em que o pedido foi feito. Utilizamos provedores de infraestrutura (hospedagem e banco de dados) como suboperadores. Não vendemos dados pessoais.</p>

      <h2>5. Segurança</h2>
      <p>Cada loja acessa somente os próprios dados, por meio de regras de segurança no banco de dados (RLS) e operações sensíveis executadas apenas no servidor.</p>

      <h2>6. Retenção</h2>
      <p>Mantemos os dados pelo tempo necessário para prestar o serviço e cumprir obrigações legais. Pedidos podem ser anonimizados a pedido do titular.</p>

      <h2>7. Seus direitos</h2>
      <p>Você pode solicitar confirmação de tratamento, acesso, correção, anonimização, portabilidade, eliminação e revogação do consentimento. Para clientes finais, a solicitação deve ser feita à loja onde o pedido foi realizado; a loja pode anonimizar seus dados pelo painel.</p>

      <h2>8. Contato</h2>
      <p>Encarregado/contato de privacidade: <strong>[definir e-mail do responsável]</strong>.</p>
    </LegalPage>
  );
}
