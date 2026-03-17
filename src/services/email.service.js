/**
 * Mock email service to replace external provider integration
 */

const sendCaregiverInvite = async ({ to, inviterName, childName, role, token }) => {
    // In a real application, you would integrate with an SMTP server or another provider.
    // For now, we log the email details to the console to avoid dependency on external services.

    const inviteLink = `nestnote://invite?token=${token}`;

    console.log('--------------------------------------------------');
    console.log(`MOCK EMAIL SENT TO: ${to}`);
    console.log(`SUBJECT: ${inviterName} invited you to track ${childName} on NestNote`);
    console.log(`BODY: ${inviterName} has invited you to join the care team for ${childName} as a ${role}.`);
    console.log(`LINK: ${inviteLink}`);
    console.log('--------------------------------------------------');

    return { success: true, message: 'Mock email logged successfully' };
};

module.exports = {
    sendCaregiverInvite
};
